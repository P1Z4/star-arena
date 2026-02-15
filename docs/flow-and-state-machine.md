## 对局阶段与状态机设计

本文件详细描述一局游戏的生命周期、阶段划分以及关键状态机，便于前后端实现统一的流程控制。

---

## 1. 顶层游戏流程（从匹配到结算）

```mermaid
flowchart TD
  enterLobby[进入大厅] --> matchOrRoom[匹配或创建房间]
  matchOrRoom --> waitPlayers[等待玩家加入]
  waitPlayers -->|人数满足或超时开始| startGame[开局]
  startGame --> assignSeat[分配玩家号1-8]
  assignSeat --> selectRole[角色选择]
  selectRole --> initGameState[初始化战局状态]
  initGameState --> gameLoop[回合循环]
  gameLoop --> checkGameEnd[检查是否满足结束条件]
  checkGameEnd -->|未结束| gameLoop
  checkGameEnd -->|结束| showResult[结算&展示结果]
  showResult --> backLobby[返回大厅]
```

---

## 2. 单局回合循环状态机

每一局游戏共用一个 `currentTurn` 计数，回合由三个阶段组成：

1. 补牌阶段（Draw）
2. 技能升级阶段（SkillUpgrade）
3. 行动阶段（Action）

```mermaid
flowchart TD
  subgraph turnLoop[单回合流程]
    startTurn[开始回合 currentTurn++] --> phaseDraw[补牌阶段 Draw]
    phaseDraw --> phaseSkill[技能升级阶段 SkillUpgrade]
    phaseSkill --> phaseAction[行动阶段 Action]
    phaseAction --> endTurn[回合结束]
  end

  endTurn --> checkAlive[检查存活玩家数]
  checkAlive -->|alive > 1| startTurn
  checkAlive -->|alive <= 1| endGame[进入游戏结束流程]
```

---

## 3. 补牌阶段（Draw Phase）流程

目标：按照玩家号顺序，为每位存活玩家补足手牌到其最大血量。

```mermaid
flowchart TD
  drawStart[开始补牌阶段] --> ensureDeck[检查&填充牌堆]
  ensureDeck --> loopPlayers[按玩家号1-8循环]
  loopPlayers --> checkAliveP[该玩家是否存活且未逃跑]
  checkAliveP -->|否| nextPlayer[跳过本玩家]
  checkAliveP -->|是| calcDraw[计算需抽牌数 = maxHp - handSize]
  calcDraw --> drawCards[从牌堆抽取相应张数]
  drawCards --> updateHand[更新手牌&通知该玩家]
  updateHand --> nextPlayer
  nextPlayer -->|还有玩家未处理| checkAliveP
  nextPlayer -->|所有玩家处理完| drawEnd[结束补牌阶段]
```

关键规则：

- 每次为某玩家抽牌前，`ensureDeck` 需确认牌堆数量 ≥ 当前在场玩家数，不足则调用“牌生成器”填充。
- 抽牌时，服务器只向抽牌玩家下发具体卡牌信息，对其他玩家仅告知“某玩家抽了一张牌”。

---

## 4. 技能升级阶段（SkillUpgrade Phase）流程

目标：根据上一回合造成的伤害，为每位玩家分配技能点，并在 30 秒内完成技能升级。

```mermaid
flowchart TD
  skillPhaseStart[开始技能升级阶段] --> grantPoints[发放技能点]
  grantPoints --> startSkillTimer[启动30秒计时器]
  startSkillTimer --> waitAlloc[等待玩家手动分配技能点]
  waitAlloc -->|玩家提交分配| applyAlloc[应用分配并更新技能等级]
  applyAlloc --> waitAlloc
  waitAlloc -->|计时结束| autoAlloc[对未分配技能点进行随机分配]
  autoAlloc --> skillPhaseEnd[结束技能升级阶段]
```

发放技能点规则：

- 第 1 回合：所有玩家统一获得 1 点技能点。
- 之后回合：每位玩家获得 `damageLastTurn` 点技能点（可在数值中设置上限，如最多 5 点）。

自动分配规则：

- 对于在倒计时结束后仍有剩余技能点的玩家：
  - 系统从其可升级的技能列表中随机选择目标技能，直至点数用完。

---

## 5. 行动阶段（Action Phase）流程

目标：所有玩家在同一时间窗口内，使用手牌和技能进行对战操作。

```mermaid
flowchart TD
  actionStart[开始行动阶段] --> startActionTimer[启动20秒计时器]
  startActionTimer --> waitActions[接收玩家行动指令]
  waitActions -->|玩家指令(CmdUseSkill/CmdUseCard)| validate[校验合法性&冷却]
  validate -->|合法| enqueueAction[加入结算队列]
  validate -->|非法| rejectAction[拒绝并提示客户端]
  enqueueAction --> waitActions
  rejectAction --> waitActions
  waitActions -->|计时结束| resolveQueue[按顺序结算行动队列]
  resolveQueue --> updateStates[更新血量/冷却/状态]
  updateStates --> checkDeaths[检测新阵亡玩家]
  checkDeaths --> updateAliveCount[更新存活人数]
  updateAliveCount --> actionEnd[结束行动阶段（进入回合结束）]
```

补充说明：

- 并发指令的具体结算顺序可以采用：
  - 按服务器接收时间排序，或
  - 先批量收集，再按“卡牌/技能优先级 + 时间戳”排序。
- 在 `checkDeaths` 步骤中：
  - 对血量 ≤ 0 的玩家设置为 `Dead` 状态，移除其后续回合中的行动资格。

---

## 6. 玩家状态变化与结束条件

### 6.1 玩家状态变化

```mermaid
flowchart TD
  Alive -->|血量<=0| Dead
  Alive -->|玩家主动退出/长时间掉线| Escaped
  Alive -->|短暂掉线| Disconnected
  Disconnected -->|重连成功| Alive
  Disconnected -->|超时| Escaped
```

说明：

- `Dead` 与 `Escaped` 都会从战斗逻辑中移除其行动与被选中资格。
- `Disconnected` 为中间态，仍保留其战局席位，可由 AI 代打或保持不动。

### 6.2 游戏结束条件

基础结束条件（可拓展）：

- 当 `Alive` 状态的玩家数量 ≤ 1 时：
  - 立即结束游戏，存活玩家为胜利者。
  - 若因特殊规则出现 0 人存活，可视为平局或根据伤害等二次判定。

---

## 7. 服务器状态机视角（简要）

可以将 `GameState.currentPhase` 设计为有限状态机：

```text
Idle -> Draw -> SkillUpgrade -> Action -> Draw -> ...
Idle -> Result (游戏结束)
```

转换规则：

- Idle → Draw：初始化完毕后自动进入第 1 回合补牌阶段。
- Draw → SkillUpgrade：所有玩家补牌完成后立即切换。
- SkillUpgrade → Action：30 秒计时结束，并完成自动分配后切换。
- Action → Draw：20 秒计时结束、队列结算与死亡判定完成，若未满足结束条件则进入下一回合 Draw。
- 任意阶段 → Result：若在阶段结算后检测到 `alivePlayerCount <= 1`，则进入结果阶段。

