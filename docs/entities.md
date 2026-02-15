## 核心数据实体设计（角色 / 技能 / 卡牌 / 玩家 / 战局）

本文件定义游戏中的主要数据实体与字段结构，语言无关（可映射到 TypeScript、C#、Java 等），供程序实现参考。

---

## 1. 通用类型与枚举

```text
DamageType        伤害类型（物理/魔法/真实/混合等，可按需扩展）
BuffType          增益/减益类型（护盾/攻击提升/沉默/眩晕等）
CardCategory      卡牌大类（Damage / Buff / Control / SelfDefence / Mixed）
SkillCategory     技能大类（同上）
TargetType        目标类型（Self / SingleOther / MultipleOthers / AllOthers / Any / DeadOnly 等）
PhaseType         当前阶段（Draw / SkillUpgrade / Action / Result）
PlayerStatus      玩家状态（Alive / Dead / Escaped / Disconnected）
GameResultType    胜负结果（Win / Lose / Draw / None）
```

各枚举的具体取值可在实现时细化，这里给出逻辑结构。

---

## 2. 角色与技能实体

### 2.1 角色模板（RoleTemplate）

> 角色在“数据表层面”的静态定义。所有对局共用。

字段建议：

- `id: string`  
  角色唯一标识，如 `"role_warrior_01"`。
- `name: string`  
  角色名称。
- `description: string`  
  背景与定位描述。
- `maxHp: number`  
  最大血量（5–8），在所有对局中保持一致。
- `skills: SkillTemplate[]`  
  该角色拥有的技能模板列表（3–8 个）。
- `powerRating: number`  
  综合强度评分，用于数值和平衡（例如 1–100）。
- `artAssetId: string`  
  角色立绘/模型的资源 ID。
- `tags: string[]`  
  自由标签（如 `["burst", "control", "low_hp"]`），便于筛选与推荐。

### 2.2 技能模板（SkillTemplate）

> 技能的静态定义，与角色关联，所有对局共享。

- `id: string`  
  技能唯一标识。
- `name: string`
- `description: string`
- `category: SkillCategory`  
  伤害 / 增益 / 控制 / 自保 / 混合。
- `baseCooldown: number`  
  基础冷却时间（以回合数为单位）。
- `maxLevel: number`  
  技能最大等级（例如 3–5 级）。
- `levelConfigs: SkillLevelConfig[]`  
  每一级的数值配置列表。
- `targetType: TargetType`  
  目标类型（自已、单体他人、多人、全体等）。
- `canTargetDead: boolean`  
  是否允许选中阵亡角色（例如复活技能）。
- `effectScriptId: string`  
  技能效果脚本/逻辑模板的 ID，用于在代码中绑定实际效果实现。

#### SkillLevelConfig（技能等级配置）

- `level: number`  
  等级（从 1 开始）。
- `cooldown: number`  
  该等级的冷却时间（若与 baseCooldown 不同，可重写；若相同则可省略）。
- `powerValue: number`  
  核心数值（例如伤害值、护盾量等）。
- `extraParams: Record<string, number | string | boolean>`  
  扩展参数，如持续回合数、命中率、护盾类型等。

### 2.3 对局中的角色实例（RoleInstance）

> 某一局游戏中，某个玩家所操控角色的状态。

- `templateId: string`  
  引用 `RoleTemplate.id`。
- `currentHp: number`  
  当前血量。
- `maxHp: number`  
  拷贝自模板 `maxHp`，理论上不在对局中改变（除非有特别规则）。
- `skills: SkillInstance[]`  
  对局内的技能状态。

### 2.4 技能实例（SkillInstance）

> 某一局中某个技能的动态状态。

- `templateId: string`  
  引用 `SkillTemplate.id`。
- `currentLevel: number`  
  当前等级，默认为 1。
- `currentCooldown: number`  
  当前剩余冷却回合数：
  - 0 表示可用。
  - >0 表示还有多少个“本局回合”之后才能再次使用。
- `timesUsed: number`  
  本局累计使用次数。

---

## 3. 卡牌与牌堆实体

### 3.1 卡牌模板（CardTemplate）

> 中央牌堆中卡牌的静态定义。

- `id: string`  
  卡牌唯一标识。
- `name: string`
- `description: string`
- `category: CardCategory`  
  伤害 / 增益 / 控制 / 自保 / 混合。
- `effectScriptId: string`  
  效果逻辑脚本 ID。
- `rarity: string`  
  稀有度（Common / Rare / Epic / Legendary 等，可选）。
- `baseParams: Record<string, number | string | boolean>`  
  基础数值参数（伤害量、护盾量、目标数量、持续回合数等）。
- `tags: string[]`  
  标签（如 `["aoe", "heal", "draw"]`，便于运营与构筑设计）。

### 3.2 卡牌实例（CardInstance）

> 对局中的具体卡牌实例。

- `instanceId: string`  
  实例 ID，用于网络同步与追踪。
- `templateId: string`  
  对应的 `CardTemplate.id`。

> **说明**:  
> 卡牌在逻辑上多为“无升级、一次性使用”，因此实例通常只需记录模板关联及所在区域。

### 3.3 牌堆（DeckState）

> 中央牌堆与弃牌堆状态。

- `drawPile: CardInstance[]`  
  抽牌堆（顶部为下一张牌），仅服务器知道完整顺序。
- `discardPile: CardInstance[]`  
  弃牌堆，记录已使用的牌。
- `randomSeed: number`  
  用于随机生成/洗牌的种子，便于重放与一致性测试。

---

## 4. 玩家与战局实体

### 4.1 玩家战局内状态（PlayerInGame）

- `playerId: string`  
  账号/玩家全局唯一 ID。
- `seatNumber: number`  
  本局中的玩家号（1–8，不重复）。
- `status: PlayerStatus`  
  当前状态：Alive / Dead / Escaped / Disconnected。
- `role: RoleInstance`  
  该玩家本局所选择角色的实例状态。
- `handCards: CardInstance[]`  
  当前手牌列表（服务器完全可见，客户端按权限下发）。
- `totalUsedSkillPoints: number`  
  累计已使用的技能点总数（用于数据分析或成就统计）。
- `damageThisTurn: number`  
  本回合造成的总伤害（在回合结束后用于计算下一回合的技能点）。
- `damageLastTurn: number`  
  上一回合造成的总伤害（技能升级阶段读取该值）。
- `isBot: boolean`  
  是否为机器人玩家（可选，用于补位）。

### 4.2 战局全局状态（GameState）

- `gameId: string`  
  本局唯一 ID。
- `players: PlayerInGame[]`  
  全部玩家状态。
- `currentTurn: number`  
  当前回合数（从 1 开始）。
- `currentPhase: PhaseType`  
- `phaseRemainingTimeMs: number`  
  当前阶段剩余时间（毫秒数），可用于客户端展示。
- `deckState: DeckState`  
  公共牌堆与弃牌堆状态。
- `alivePlayerCount: number`  
  当前存活玩家数量（便于快速判定结束条件）。
- `winnerPlayerIds: string[]`  
  胜利玩家列表（游戏结束后填充）。
- `createdAt: number`  
  建局时间（时间戳）。
- `lastUpdateAt: number`  
  最近一次状态更新时间（时间戳）。

---

## 5. 阶段与计时控制实体

### 5.1 阶段计时（PhaseTimer）

- `phase: PhaseType`  
- `startTime: number`  
  阶段开始时间（服务器时间戳）。
- `durationMs: number`  
  阶段总时长（毫秒）。
- `isPaused: boolean`  
  是否暂停（极端情况下可用，如服务器维护预处理）。

> 服务器每次 Tick 或状态变更时据此更新 `GameState.phaseRemainingTimeMs`。

---

## 6. 事件与指令（简要）

为便于实现实时同步，推荐使用“事件/指令”结构：

### 6.1 客户端 → 服务器 指令（示例）

- `CmdUseSkill`  
  - `playerId`  
  - `skillTemplateId`  
  - `targetPlayerIds: string[]`
- `CmdUseCard`  
  - `playerId`  
  - `cardInstanceId`  
  - `targetPlayerIds: string[]`
- `CmdAllocateSkillPoints`  
  - `playerId`  
  - `allocations: { skillTemplateId: string; points: number; }[]`

### 6.2 服务器 → 客户端 事件（示例）

- `EvtCardDrawn`  
  - 对抽牌玩家：包含 `cardInstanceId + templateId`。  
  - 对其他玩家：只广播“X 号玩家抽了一张牌”，不含模板信息。
- `EvtSkillUsed` / `EvtCardUsed`
- `EvtPlayerHpChanged`
- `EvtPlayerDied`
- `EvtPlayerEscaped`
- `EvtPhaseChanged`

> 事件结构可在网络协议层进一步细化，本文件重点在实体与状态定义。

---

## 7. 映射到典型语言的简单示例（TypeScript 伪代码）

> 以下为简单示例，展示上述实体如何落地到代码（实际项目可单独建立 `models` 文件夹）。

```ts
type PhaseType = "Draw" | "SkillUpgrade" | "Action" | "Result";
type PlayerStatus = "Alive" | "Dead" | "Escaped" | "Disconnected";

interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  maxHp: number; // 5–8
  skills: SkillTemplate[];
  powerRating: number;
  artAssetId: string;
  tags: string[];
}

interface SkillTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  baseCooldown: number;
  maxLevel: number;
  levelConfigs: SkillLevelConfig[];
  targetType: string;
  canTargetDead: boolean;
  effectScriptId: string;
}

interface SkillLevelConfig {
  level: number;
  cooldown: number;
  powerValue: number;
  extraParams: Record<string, any>;
}

interface SkillInstance {
  templateId: string;
  currentLevel: number;
  currentCooldown: number;
  timesUsed: number;
}

interface RoleInstance {
  templateId: string;
  currentHp: number;
  maxHp: number;
  skills: SkillInstance[];
}
```

> 更完整的代码实现可在真正开始编码时扩展，本文件目标是把“需要有哪些字段”说清楚。

