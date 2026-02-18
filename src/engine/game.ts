import {
  CardInstance,
  GameState,
  GameMode,
  PlayerInGame,
  RoleInstance,
  SkillInstance,
} from "../models";
import { ROLE_TEMPLATES, DIVINE_GENERAL_ROLE_ID } from "../data/characters";
import { CARD_TEMPLATES } from "../data/cards";

/** 团队模式超过3回合：进攻牌映射到最高级版本 */
const OFFENSIVE_CARD_MAX_MAP: Record<string, string> = {
  card_fire_bolt_1: "card_fire_bolt_3",
  card_fire_bolt_2: "card_fire_bolt_3",
  card_shadow_dart_1: "card_shadow_dart_3",
  card_shadow_dart_2: "card_shadow_dart_3",
  card_light_spear_1: "card_light_spear_3",
  card_light_spear_2: "card_light_spear_3",
  card_flame_wave_1: "card_flame_wave_2",
  card_thunder_chain_1: "card_thunder_chain_2",
  card_quake_1: "card_quake_2",
  card_arrow_rain_1: "card_arrow_rain_2",
};
/** 进攻牌：Damage 分类 或 Mixed 且含 damage 标签（团队模式觉醒显示用） */
export function isOffensiveCard(templateId: string): boolean {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === templateId);
  if (!tmpl) return false;
  if (tmpl.category === "Damage") return true;
  return tmpl.category === "Mixed" && tmpl.tags.includes("damage");
}
function getMaxLevelOffensiveId(templateId: string): string {
  return OFFENSIVE_CARD_MAX_MAP[templateId] ?? templateId;
}
/** PLUS 加成：数值 +1 */
function applyPlusToParams(
  params: Record<string, number | string | boolean>
): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    out[k] = typeof v === "number" ? v + 1 : v;
  }
  return out;
}

let nextGameId = 1;
let nextCardInstanceId = 1;

function createRoleInstance(templateId: string): RoleInstance {
  const tmpl = ROLE_TEMPLATES.find((r) => r.id === templateId);
  if (!tmpl) {
    throw new Error(`Unknown role template: ${templateId}`);
  }
  const skills: SkillInstance[] = tmpl.skills.map((s) => ({
    templateId: s.id,
    currentLevel: 1,
    currentCooldown: 0,
    timesUsed: 0,
  }));
  return {
    templateId: tmpl.id,
    currentHp: tmpl.maxHp,
    maxHp: tmpl.maxHp,
    shield: 0,
    skills,
  };
}

/** Bot 不可选用神将 */
function randomRoleId(): string {
  const botEligible = ROLE_TEMPLATES.filter((r) => r.id !== DIVINE_GENERAL_ROLE_ID);
  const idx = Math.floor(Math.random() * botEligible.length);
  return botEligible[idx].id;
}

function createCardInstance(templateId: string): CardInstance {
  return {
    instanceId: `card_inst_${nextCardInstanceId++}`,
    templateId,
  };
}

function buildInitialDeck(): CardInstance[] {
  // Simple approach: 2 copies of each template
  const pile: CardInstance[] = [];
  for (const card of CARD_TEMPLATES) {
    pile.push(createCardInstance(card.id));
    pile.push(createCardInstance(card.id));
  }
  // Shuffle
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

function ensureDeckHasAtLeast(drawPile: CardInstance[], minCount: number) {
  while (drawPile.length < minCount) {
    const tmpl =
      CARD_TEMPLATES[Math.floor(Math.random() * CARD_TEMPLATES.length)];
    drawPile.push(createCardInstance(tmpl.id));
  }
}

export interface CreateGameOptions {
  gameMode: GameMode;
  /** For personal: 2–8; for team always 8. */
  playerCount?: number;
  /** Role template id for human (P1). If not set, random. */
  humanRoleId?: string;
  /** 局内显示的用户名（替代 P1） */
  humanDisplayName?: string;
  /** 1v1 时对手（P2 Bot）的显示名 */
  opponentDisplayName?: string;
}

/** Bot 局内随机显示名池，每局随机分配不重复 */
const BOT_DISPLAY_NAMES = [
  "霸道的温柔", "林间漫步", "虎瘦雄心在", "迟暮花未央", "黑道学生",
  "蚊子你还是改吃素吧", "何必自导自演", "樱清木然", "我为王者ヴ", "永生天下",
  "月夜舞尽离殇", "シ剑留痕", "星坠孤城", "清水幽魚", "黑暗シ战魂",
  "孤雪寂江│寒", "随梦逐流", "一羽霓裳等君还", "少年玩命卟玩心~", "伤丶半世流离",
  "素衣青丝", "玫瑰→盛夏", "酷到招风", "明骚易躲暗箭难防", "此刻的此刻只是无奈",
  "下骨瓷", "梦醒月落", "七重纱衣", "陪你奋斗有我强悍的温柔", "梦醉西楼",
  "冷眼看你↖演", "挽弓射天狼", "血色杀戮者", "紫陌彡红尘", "丿飓风丨音速",
  "盾破⌒千軍", "薄荷糖的夏天", "单身闯天下シ", "慠视苍鉎", "天降幽鬼↖",
  "嗜血妖娆", "独领ㄨ五尊", "♀举火焚天♂", "牛斩天虾", "战殇",
  "浮生远离", "至尊狂魔", "雪漫似穹天", "逍遥独凌天", "锦年衍生烦愁",
  "蓦然回首丶如此不堪。", "狂神の战天", "坐在坟前调戏鬼", "森芋暖暖", "白衣男神",
  "徒手战沙场", "傲视之巅", "王者↖孤独", "王者丶剑啸", "婪念念",
  "对沵的情只深不浅", "半陰天ゆ", "幻妖の寶貝", "暖南倾绿", "暴走通缉者",
  "潇湘幽竹", "灭神轰仙", "灬煞桖江楜", "长街有风", "红颜劫",
  "吟雪照山乾", "冷风影", "情つ不缺钱", "凉生凉忆", "莫殇鑫",
  "一剑破苍天", "无语问苍天", "女王大人", "紫火凤の", "狂战天下",
  "挥剑断天下", "酸甜柚子", "薄荷凉", "待卿归来", "北燕南飞",
  "触不及的温柔", "冷暖自知-", "狂暴", "￠对猪乱弹琴", "痞子绅士",
  "血染迷恋", "夜上濃妝", "恋雪兮陌", "残血战狼王", "越是在乎的人越猜不透",
  "一缕茶烟", "战磕女王", "清亭长日", "笑望江山", "野性稳江山",
  "傲雪寒梅", "零帝", "笙歌君独幽", "独坐山巅", "Banana",
];

function shuffleNames(count: number): string[] {
  const copy = [...BOT_DISPLAY_NAMES];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/** 返回随机不重复的 Bot 显示名，用于决斗场选人等 */
export function getRandomBotNames(count: number): string[] {
  return shuffleNames(count);
}

export function createGame(
  optionsOrCount: CreateGameOptions | number
): GameState {
  const options: CreateGameOptions =
    typeof optionsOrCount === "number"
      ? { gameMode: "personal", playerCount: optionsOrCount }
      : optionsOrCount;

  const gameMode = options.gameMode;
  const playerCount =
    gameMode === "team" ? 8 : Math.min(8, Math.max(2, options.playerCount ?? 4));
  const humanRoleId = options.humanRoleId;
  const humanDisplayName = options.humanDisplayName?.trim() || "Player 1";
  const opponentDisplayName = options.opponentDisplayName?.trim();
  const botNames =
    playerCount === 2 && opponentDisplayName
      ? [opponentDisplayName]
      : shuffleNames(playerCount - 1);
  let botIndex = 0;

  const players: PlayerInGame[] = [];
  const humanSeat = 1;
  const teamAIds = new Set(["P1", "P2", "P3", "P4"]);
  const teamBIds = new Set(["P5", "P6", "P7", "P8"]);

  for (let i = 0; i < playerCount; i++) {
    const playerId = `P${i + 1}`;
    const isHuman = i + 1 === humanSeat;
    const roleId =
      isHuman && humanRoleId
        ? humanRoleId
        : randomRoleId();
    const roleInstance = createRoleInstance(roleId);
    const teamId =
      gameMode === "team"
        ? teamAIds.has(playerId)
          ? "teamA"
          : "teamB"
        : undefined;
    const displayName = isHuman
      ? humanDisplayName
      : gameMode === "personal" && !opponentDisplayName
        ? "Bot"
        : botNames[botIndex++];
    players.push({
      playerId,
      seatNumber: i + 1,
      status: "Alive",
      role: roleInstance,
      handCards: [],
      totalUsedSkillPoints: 0,
      damageThisTurn: 0,
      damageLastTurn: 0,
      isBot: !isHuman,
      displayName,
      teamId,
      totalDamageDealt: 0,
      totalDamageReceived: 0,
      kills: 0,
    });
  }

  const deck = buildInitialDeck();

  const state: GameState = {
    gameId: `G${nextGameId++}`,
    players,
    currentTurn: 0,
    currentPhase: "Draw",
    phaseRemainingTimeMs: 0,
    deckState: {
      drawPile: deck,
      discardPile: [],
    },
    alivePlayerCount: players.length,
    winnerPlayerIds: [],
    gameMode,
    deathOrder: [],
  };

  return state;
}

/** Get team id for a player (team mode only). */
export function getTeamId(state: GameState, playerId: string): string | undefined {
  return state.players.find((p) => p.playerId === playerId)?.teamId;
}

/** True if both players are on the same team (and game is team mode). */
export function isSameTeam(
  state: GameState,
  playerIdA: string,
  playerIdB: string
): boolean {
  if (state.gameMode !== "team") return false;
  const tA = getTeamId(state, playerIdA);
  const tB = getTeamId(state, playerIdB);
  return tA != null && tA === tB;
}

/** Alive players that can be targeted for damage (exclude self and teammates in team mode). */
export function getValidDamageTargets(
  state: GameState,
  sourcePlayerId: string
): PlayerInGame[] {
  const alive = getAlivePlayers(state);
  return alive.filter(
    (p) =>
      p.playerId !== sourcePlayerId &&
      !isSameTeam(state, sourcePlayerId, p.playerId)
  );
}

function getAlivePlayers(state: GameState): PlayerInGame[] {
  return state.players.filter((p) => p.status === "Alive");
}

/** Each round, at most one bot can escape; each alive bot has BOT_ESCAPE_CHANCE (2%) to be the one. */
const BOT_ESCAPE_CHANCE = 0.02;

function tryBotEscapeRound(state: GameState): void {
  const aliveBots = state.players.filter(
    (p) => p.isBot && p.status === "Alive"
  );
  if (aliveBots.length === 0) return;
  // Random order so 2% is per bot and we take at most one
  for (let i = aliveBots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [aliveBots[i], aliveBots[j]] = [aliveBots[j], aliveBots[i]];
  }
  for (const p of aliveBots) {
    if (Math.random() < BOT_ESCAPE_CHANCE) {
      p.status = "Escaped";
      state.alivePlayerCount = getAlivePlayers(state).length;
      return;
    }
  }
}

/** Dead players that can be revived by Raise Ally: in personal mode only self (if dead); in team mode self or dead teammates. */
export function getValidReviveTargets(
  state: GameState,
  casterPlayerId: string
): PlayerInGame[] {
  const dead = state.players.filter((p) => p.status === "Dead");
  if (state.gameMode === "personal") {
    return dead.filter((p) => p.playerId === casterPlayerId);
  }
  return dead.filter(
    (p) =>
      p.playerId === casterPlayerId ||
      isSameTeam(state, casterPlayerId, p.playerId)
  );
}

function revivePlayer(
  state: GameState,
  target: PlayerInGame,
  sourcePlayerId?: string,
  setRaiseAllyImmune?: boolean
) {
  if (target.status !== "Dead") return;
  target.status = "Alive";
  target.role.currentHp = 1;
  target.role.shield = 1;
  state.alivePlayerCount = getAlivePlayers(state).length;
  state.lastRevive = {
    targetPlayerId: target.playerId,
    sourcePlayerId: sourcePlayerId ?? target.playerId,
  };
  if (setRaiseAllyImmune) {
    state.damageImmuneUntilEndOfTurn = state.damageImmuneUntilEndOfTurn ?? [];
    if (!state.damageImmuneUntilEndOfTurn.includes(target.playerId)) {
      state.damageImmuneUntilEndOfTurn.push(target.playerId);
    }
  }
  // So "first one dead" is not the revived player if they die again later
  if (state.deathOrder?.length) {
    state.deathOrder = state.deathOrder.filter((id) => id !== target.playerId);
  }
}

function applyDamage(
  state: GameState,
  source: PlayerInGame | null,
  target: PlayerInGame,
  amount: number,
  bypassShield?: boolean
) {
  if (amount <= 0) return;
  if (target.status !== "Alive") return;
  if (state.damageImmuneUntilEndOfTurn?.includes(target.playerId)) return;
  if (
    state.gameMode === "team" &&
    source &&
    source.teamId != null &&
    source.teamId === target.teamId
  ) {
    return;
  }

  let remaining = amount;

  // One-time: ignore next damage
  if (target.role.ignoreNextDamage) {
    target.role.ignoreNextDamage = false;
    return;
  }

  // One-time: reduce by percent (unless bypassing)
  if (!bypassShield && target.role.nextDamageReductionPercent != null) {
    const pct = target.role.nextDamageReductionPercent;
    target.role.nextDamageReductionPercent = undefined;
    remaining = Math.max(0, Math.floor((remaining * (100 - pct)) / 100));
  }
  if (remaining <= 0) return;

  // First consume shield, then HP (unless piercing)
  if (!bypassShield && target.role.shield > 0) {
    const absorbed = Math.min(target.role.shield, remaining);
    target.role.shield -= absorbed;
    remaining -= absorbed;
  }

  if (remaining <= 0) return;

  // Cheat death: if would die, set to 1 HP instead (one-time)
  if (
    target.role.ignoreNextLethal &&
    target.role.currentHp - remaining <= 0
  ) {
    target.role.ignoreNextLethal = false;
    target.role.currentHp = 1;
    const nonLethal = remaining - 1;
    if (source) {
      source.damageThisTurn += nonLethal;
      source.totalDamageDealt = (source.totalDamageDealt ?? 0) + nonLethal;
    }
    target.totalDamageReceived = (target.totalDamageReceived ?? 0) + nonLethal;
    return;
  }

  target.role.currentHp -= remaining;
  const actualDamage = remaining;
  if (source) {
    source.damageThisTurn += actualDamage;
    source.totalDamageDealt = (source.totalDamageDealt ?? 0) + actualDamage;
  }
  target.totalDamageReceived = (target.totalDamageReceived ?? 0) + actualDamage;

  if (target.role.currentHp <= 0) {
    target.role.currentHp = 0;
    target.status = "Dead";
    if (source) source.kills = (source.kills ?? 0) + 1;
    if (!state.deathOrder) state.deathOrder = [];
    state.deathOrder.push(target.playerId);
    // 角色死亡后立刻失去所有手牌，且不可成为攻击目标、不可发起攻击（getValidDamageTargets 仅含存活者）
    for (const c of target.handCards) {
      state.deckState.discardPile.push(c);
    }
    target.handCards = [];
    state.alivePlayerCount = getAlivePlayers(state).length;

    // Necromancer Raise Ally: self-revive once when dying if skill is off cooldown
    if (target.role.templateId === "role_necromancer") {
      const raiseAlly = target.role.skills.find(
        (s) => s.templateId === "skill_raise_ally"
      );
      if (raiseAlly && raiseAlly.currentCooldown === 0) {
        revivePlayer(state, target, undefined, true);
        const { tmpl } = getSkillTemplate(raiseAlly);
        const levelCfg = tmpl?.levelConfigs.find(
          (c) => c.level === raiseAlly.currentLevel
        );
        raiseAlly.currentCooldown = Math.max(
          1,
          levelCfg?.cooldown ?? tmpl?.baseCooldown ?? 1
        );
      }
    }
  }
}

function healPlayer(target: PlayerInGame, amount: number) {
  if (amount <= 0) return;
  if (target.status !== "Alive") return;
  target.role.currentHp = Math.min(
    target.role.maxHp,
    target.role.currentHp + amount
  );
}

function addShield(target: PlayerInGame, amount: number) {
  if (amount <= 0) return;
  if (target.status !== "Alive") return;
  target.role.shield += amount;
}

function getSkillTemplate(skill: SkillInstance): {
  tmpl: (typeof ROLE_TEMPLATES)[number]["skills"][number] | undefined;
} {
  for (const role of ROLE_TEMPLATES) {
    const found = role.skills.find((s) => s.id === skill.templateId);
    if (found) return { tmpl: found };
  }
  return { tmpl: undefined };
}

function resolveSkillEffect(
  state: GameState,
  player: PlayerInGame,
  skill: SkillInstance,
  explicitTarget?: PlayerInGame
) {
  const { tmpl } = getSkillTemplate(skill);
  if (!tmpl) return;

  const damageTargets = getValidDamageTargets(state, player.playerId);

  switch (tmpl.effectScriptId) {
    case "skill_damage_single": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 1;
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage);
      break;
    }
    case "skill_damage_all": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 1;
      for (const t of damageTargets) {
        applyDamage(state, player, t, damage);
      }
      break;
    }
    case "skill_self_shield": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const shield = cfg?.powerValue ?? 1;
      addShield(player, shield);
      break;
    }
    case "skill_heal_and_shield_self": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const heal = cfg?.powerValue ?? 1;
      const shield = typeof cfg?.extraParams?.shield === "number" ? cfg.extraParams.shield : (cfg?.powerValue ?? 1);
      healPlayer(player, heal);
      addShield(player, Number(shield));
      break;
    }
    case "skill_damage_and_heal_self": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const value = cfg?.powerValue ?? 2;
      const damage = value;
      const heal = Math.max(1, Math.floor(value / 2));
      if (damageTargets.length > 0) {
        const target =
          explicitTarget &&
          damageTargets.some((p) => p.playerId === explicitTarget.playerId)
            ? explicitTarget
            : damageTargets[Math.floor(Math.random() * damageTargets.length)];
        applyDamage(state, player, target, damage);
      }
      healPlayer(player, heal);
      break;
    }
    case "skill_damage_and_stun": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 2;
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage);
      break;
    }
    case "skill_piercing_damage": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 2;
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage, true);
      break;
    }
    case "skill_damage_two_random": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 1;
      const shuffled = [...damageTargets].sort(() => Math.random() - 0.5);
      const count = Math.min(2, shuffled.length);
      for (let i = 0; i < count; i++) {
        applyDamage(state, player, shuffled[i], damage);
      }
      break;
    }
    case "skill_damage_and_slow":
    case "skill_damage_plus_poison": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 2;
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage);
      break;
    }
    case "skill_damage_inverse_hp": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const baseDamage = cfg?.powerValue ?? 2;
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      const maxHp = target.role.maxHp;
      const currentHp = Math.max(1, target.role.currentHp);
      const damage = Math.max(1, Math.floor(baseDamage * (maxHp / currentHp)));
      applyDamage(state, player, target, damage);
      break;
    }
    case "skill_damage_all_and_reduce_taken": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 1;
      for (const t of damageTargets) {
        applyDamage(state, player, t, damage);
      }
      const shieldAmount = cfg?.extraParams?.shield ?? 1;
      addShield(player, Number(shieldAmount));
      break;
    }
    case "skill_chain_damage": {
      const cfg = tmpl.levelConfigs.find(
        (c) => c.level === skill.currentLevel
      );
      const damage = cfg?.powerValue ?? 1;
      if (damageTargets.length === 0) return;
      let currentTarget =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, currentTarget, damage);
      break;
    }
    case "skill_revive": {
      const valid = getValidReviveTargets(state, player.playerId);
      if (
        !explicitTarget ||
        !valid.some((p) => p.playerId === explicitTarget.playerId)
      )
        return;
      if (explicitTarget.status !== "Dead") return;
      revivePlayer(state, explicitTarget, player.playerId, true);
      break;
    }
    default:
    // Other specialised effects (silence, slow, poison, etc.) not yet implemented.
  }
}

function resolveSimpleCardEffect(
  state: GameState,
  player: PlayerInGame,
  card: CardInstance,
  explicitTarget?: PlayerInGame
) {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
  if (!tmpl) return;

  const isPlus =
    state.gameMode === "team" &&
    state.currentTurn > 3 &&
    !isOffensiveCard(card.templateId);
  const params = isPlus ? applyPlusToParams(tmpl.baseParams) : tmpl.baseParams;

  const others = getAlivePlayers(state).filter(
    (p) => p.playerId !== player.playerId
  );
  const damageTargets = getValidDamageTargets(state, player.playerId);

  switch (tmpl.effectScriptId) {
    case "card_damage_single": {
      const damage = Number(params.damage ?? 1);
      if (damageTargets.length === 0) return;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage);
      break;
    }
    case "card_damage_all": {
      const damage = Number(params.damage ?? 1);
      for (const t of damageTargets) {
        applyDamage(state, player, t, damage);
      }
      break;
    }
    case "card_heal_self": {
      const heal = Number(params.heal ?? 1);
      healPlayer(player, heal);
      break;
    }
    case "card_damage_and_heal_self": {
      const damage = Number(params.damage ?? 1);
      const heal = Number(params.heal ?? 1);
      if (damageTargets.length > 0) {
        const target =
          explicitTarget &&
          damageTargets.some((p) => p.playerId === explicitTarget.playerId)
            ? explicitTarget
            : damageTargets[Math.floor(Math.random() * damageTargets.length)];
        applyDamage(state, player, target, damage);
      }
      healPlayer(player, heal);
      break;
    }
    case "card_shield_self": {
      const shield = Number(params.shield ?? 1);
      addShield(player, shield);
      break;
    }
    case "card_hp_to_shield": {
      const hpCost = Number(params.hpCost ?? 1);
      const shield = Number(params.shield ?? 2);
      if (player.status === "Alive") {
        player.role.currentHp = Math.max(1, player.role.currentHp - hpCost);
        addShield(player, shield);
      }
      break;
    }
    case "card_damage_reduction": {
      const reductionPercent = Number(params.reductionPercent ?? 50);
      if (player.status === "Alive") {
        player.role.nextDamageReductionPercent = reductionPercent;
      }
      break;
    }
    case "card_one_hit_immunity": {
      if (player.status === "Alive") {
        player.role.ignoreNextDamage = true;
      }
      break;
    }
    case "card_piercing_damage_single": {
      const damage = Number(params.damage ?? 1);
      if (damageTargets.length === 0) break;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      applyDamage(state, player, target, damage, true);
      break;
    }
    case "card_damage_multi_random": {
      const damage = Number(params.damage ?? 1);
      const targetCount = Number(params.targets ?? 2);
      for (let i = 0; i < targetCount && damageTargets.length > 0; i++) {
        const idx = Math.floor(Math.random() * damageTargets.length);
        const t = damageTargets[idx];
        applyDamage(state, player, t, damage);
      }
      break;
    }
    case "card_damage_all_with_self": {
      const damageOthers = Number(params.damageOthers ?? 1);
      const damageSelf = Number(params.damageSelf ?? 0);
      for (const t of damageTargets) applyDamage(state, player, t, damageOthers);
      if (damageSelf > 0) applyDamage(state, null, player, damageSelf);
      break;
    }
    case "card_regen_self": {
      const healPerTurn = Number(params.healPerTurn ?? 1);
      const duration = Number(params.duration ?? 2);
      for (let i = 0; i < duration; i++) healPlayer(player, healPerTurn);
      break;
    }
    case "card_cleanse_and_heal": {
      const heal = Number(params.heal ?? 1);
      healPlayer(player, heal);
      break;
    }
    case "card_conditional_heal": {
      const lowHpThreshold = Number(params.lowHpThreshold ?? 2);
      const lowHpHeal = Number(params.lowHpHeal ?? 2);
      const normalHeal = Number(params.normalHeal ?? 1);
      const heal =
        player.role.currentHp <= lowHpThreshold ? lowHpHeal : normalHeal;
      healPlayer(player, heal);
      break;
    }
    case "card_cheat_death": {
      if (player.status === "Alive") player.role.ignoreNextLethal = true;
      break;
    }
    case "card_shield_and_reflect": {
      const shield = Number(params.shield ?? 2);
      addShield(player, shield);
      break;
    }
    case "card_execute_style": {
      const baseDamage = Number(params.baseDamage ?? 2);
      const executeThreshold = Number(params.executeThreshold ?? 2);
      const executeDamage = Number(params.executeDamage ?? 4);
      if (damageTargets.length === 0) break;
      const target =
        explicitTarget &&
        damageTargets.some((p) => p.playerId === explicitTarget.playerId)
          ? explicitTarget
          : damageTargets[Math.floor(Math.random() * damageTargets.length)];
      const dmg =
        target.role.currentHp <= executeThreshold ? executeDamage : baseDamage;
      applyDamage(state, player, target, dmg);
      break;
    }
    default:
    // Other effects not implemented in this prototype.
  }
}

/** 超过3回合后技能等级上限为10，否则为3。 */
function getSkillMaxLevel(state: GameState): number {
  return state.currentTurn > 3 ? 10 : 3;
}

/** 超过3回合时应用一次：技能等级上限10，存活者最大血量+5、当前血量+5（不超过新上限）、护盾+5。
 * 团队模式额外：手牌中进攻牌升级为最高级；之后抽到的进攻牌仅最高级；非进攻牌变为 PLUS（+1 属性）。
 * 阵亡角色不获得血量、护盾或手牌。 */
function applyRound3BonusIfNeeded(state: GameState) {
  if (state.currentTurn <= 3 || state.round3BonusApplied) return;
  state.round3BonusApplied = true;
  const alive = getAlivePlayers(state);
  for (const p of alive) {
    p.role.maxHp += 5;
    p.role.currentHp = Math.min(p.role.currentHp + 5, p.role.maxHp);
    p.role.shield += 5;
  }
  if (state.gameMode === "team") {
    for (const p of alive) {
      for (const c of p.handCards) {
        if (isOffensiveCard(c.templateId)) {
          c.templateId = getMaxLevelOffensiveId(c.templateId);
        }
      }
    }
  }
}

function drawPhase(state: GameState) {
  state.currentPhase = "Draw";
  state.currentTurn += 1;
  state.damageImmuneUntilEndOfTurn = undefined;
  applyRound3BonusIfNeeded(state);
  // Solo Duel (personal): bots cannot escape. Team mode only: 2% per bot, max 1 escape per round.
  if (state.gameMode !== "personal") {
    tryBotEscapeRound(state);
  }
  const alive = getAlivePlayers(state);
  const drawPile = state.deckState.drawPile;

  for (const p of alive.sort((a, b) => a.seatNumber - b.seatNumber)) {
    const maxHp = p.role.maxHp;
    const need = Math.max(0, maxHp - p.handCards.length);
    if (need <= 0) continue;

    ensureDeckHasAtLeast(drawPile, alive.length);
    for (let i = 0; i < need; i++) {
      if (drawPile.length === 0) {
        ensureDeckHasAtLeast(drawPile, alive.length);
      }
      const card = drawPile.pop();
      if (card) {
        if (
          state.gameMode === "team" &&
          state.currentTurn > 3 &&
          isOffensiveCard(card.templateId)
        ) {
          card.templateId = getMaxLevelOffensiveId(card.templateId);
        }
        p.handCards.push(card);
      }
    }
  }
}

/** Bots play ALL cards in hand and use EVERY skill that is off CD (each once). */
const BOT_PREFER_TARGET_HUMAN_CHANCE = 0.6; // When picking single target, 60% target human if alive

function skillUpgradePhase(state: GameState, humanPlayerId?: string) {
  state.currentPhase = "SkillUpgrade";
  const alive = getAlivePlayers(state);
  const skillMaxLevel = getSkillMaxLevel(state);

  for (const p of alive) {
    const skillPoints = state.currentTurn === 1 ? 1 : p.damageLastTurn;
    p.pendingSkillPoints = Math.max(0, skillPoints);
  }

  // Auto-allocate for bots only
  for (const p of alive) {
    if (humanPlayerId && p.playerId === humanPlayerId) continue;
    let remaining = p.pendingSkillPoints ?? 0;
    while (remaining > 0) {
      const upgradable = p.role.skills.filter(
        (s) => s.currentLevel < skillMaxLevel
      );
      if (upgradable.length === 0) break;
      const chosen =
        upgradable[Math.floor(Math.random() * upgradable.length)];
      chosen.currentLevel += 1;
      p.totalUsedSkillPoints += 1;
      remaining -= 1;
    }
    p.pendingSkillPoints = 0;
  }
}

function tickCooldowns(state: GameState) {
  for (const p of state.players) {
    for (const s of p.role.skills) {
      if (s.currentCooldown > 0) {
        s.currentCooldown -= 1;
      }
    }
  }
}

function actionPhase(state: GameState) {
  state.currentPhase = "Action";
  const alive = getAlivePlayers(state);

  // Reset current turn damage
  for (const p of alive) {
    p.damageThisTurn = 0;
  }

  // Simple bot behaviour: each alive player tries to play up to 1 random card.
  for (const p of alive) {
    if (p.handCards.length === 0) continue;
    const idx = Math.floor(Math.random() * p.handCards.length);
    const card = p.handCards.splice(idx, 1)[0];
    resolveSimpleCardEffect(state, p, card);
    state.deckState.discardPile.push(card);
  }

  endActionPhase(state);
}

function endActionPhase(state: GameState) {
  // End of action phase: copy damageThisTurn -> damageLastTurn, tick cooldowns.
  for (const p of state.players) {
    p.damageLastTurn = p.damageThisTurn;
    p.damageThisTurn = 0;
  }

  tickCooldowns(state);
}

export function runOneTurn(state: GameState) {
  if (state.alivePlayerCount <= 1) return;
  drawPhase(state);
  skillUpgradePhase(state);
  actionPhase(state);
}

// --- UI-oriented helpers ---

/** Run draw + skill-upgrade (bots auto-allocate; human keeps pendingSkillPoints). Does NOT advance to Action. */
export function startTurnForHumanControl(
  state: GameState,
  humanPlayerId?: string
) {
  if (state.alivePlayerCount <= 1) return;
  drawPhase(state);
  skillUpgradePhase(state, humanPlayerId);
  // Stay in SkillUpgrade until UI calls advanceToActionPhase
}

/** Spend one human skill point on a skill. Returns true if spent. */
export function allocateSkillPoint(
  state: GameState,
  playerId: string,
  skillTemplateId: string
): boolean {
  const player = state.players.find((p) => p.playerId === playerId);
  if (!player) return false;
  if (player.status !== "Alive") return false;
  const points = player.pendingSkillPoints ?? 0;
  if (points <= 0) return false;
  const skill = player.role.skills.find((s) => s.templateId === skillTemplateId);
  if (!skill) return false;
  const skillMaxLevel = getSkillMaxLevel(state);
  if (skill.currentLevel >= skillMaxLevel) return false;
  skill.currentLevel += 1;
  player.totalUsedSkillPoints += 1;
  player.pendingSkillPoints = points - 1;
  return true;
}

/** Move from SkillUpgrade to Action phase and reset pendingSkillPoints. */
export function advanceToActionPhase(state: GameState) {
  state.currentPhase = "Action";
  const alive = getAlivePlayers(state);
  for (const p of state.players) {
    p.pendingSkillPoints = 0;
    p.damageThisTurn = 0;
  }
}

/** Human plays one card by instanceId. Returns true if played. */
export function playCardForPlayer(
  state: GameState,
  playerId: string,
  cardInstanceId: string,
  targetPlayerId?: string
): boolean {
  const player = state.players.find((p) => p.playerId === playerId);
  if (!player) return false;
  if (player.status !== "Alive") return false;
  const idx = player.handCards.findIndex((c) => c.instanceId === cardInstanceId);
  if (idx === -1) return false;
  const card = player.handCards.splice(idx, 1)[0];
  const target =
    targetPlayerId &&
    state.players.find(
      (p) => p.playerId === targetPlayerId && p.status === "Alive"
    );
  resolveSimpleCardEffect(state, player, card, target);
  state.deckState.discardPile.push(card);
  return true;
}

/** Human uses a role skill by templateId. Returns true if used. Necromancer's Raise Ally can be used when the caster is dead. */
export function useSkillForPlayer(
  state: GameState,
  playerId: string,
  skillTemplateId: string,
  targetPlayerId?: string
): boolean {
  const player = state.players.find((p) => p.playerId === playerId);
  if (!player) return false;
  const skill = player.role.skills.find((s) => s.templateId === skillTemplateId);
  if (!skill) return false;
  const { tmpl } = getSkillTemplate(skill);
  const isRaiseAlly = tmpl?.effectScriptId === "skill_revive";
  if (player.status !== "Alive" && !isRaiseAlly) return false;
  if (skill.currentCooldown > 0) return false;
  let target: PlayerInGame | undefined;
  if (targetPlayerId) {
    const found = state.players.find((p) => p.playerId === targetPlayerId);
    if (tmpl?.effectScriptId === "skill_revive") {
      const validRevive = getValidReviveTargets(state, playerId);
      target =
        found && validRevive.some((p) => p.playerId === found.playerId)
          ? found
          : undefined;
    } else {
      target =
        found && found.status === "Alive" ? found : undefined;
    }
  }

  resolveSkillEffect(state, player, skill, target);

  const levelCfg = tmpl?.levelConfigs.find(
    (c) => c.level === skill.currentLevel
  );
  const cd = levelCfg?.cooldown ?? tmpl?.baseCooldown ?? 1;
  skill.currentCooldown = Math.max(1, cd);
  skill.timesUsed += 1;
  return true;
}

/** Pick a single target for damage from valid targets; prefers human with BOT_PREFER_TARGET_HUMAN_CHANCE. */
function pickBotTarget(
  validTargets: PlayerInGame[],
  humanPlayerId: string
): string | null {
  if (validTargets.length === 0) return null;
  const human = validTargets.find((x) => x.playerId === humanPlayerId);
  if (human && Math.random() < BOT_PREFER_TARGET_HUMAN_CHANCE) {
    return human.playerId;
  }
  return validTargets[Math.floor(Math.random() * validTargets.length)].playerId;
}

export type BotAction =
  | { type: "card"; botId: string; cardInstanceId: string; targetPlayerId: string | null }
  | { type: "skill"; botId: string; skillTemplateId: string; targetPlayerId: string | null };

/** Returns all bot actions: for each bot, every skill with CD=0 (once each), then every card in hand. Does not modify state. In team mode, damage targets only enemies. */
export function getBotActionsForTurn(
  state: GameState,
  humanPlayerId: string
): BotAction[] {
  const alive = getAlivePlayers(state);
  const actions: BotAction[] = [];
  for (const p of alive) {
    if (p.playerId === humanPlayerId) continue;
    const damageTargets = getValidDamageTargets(state, p.playerId);

    // 1) All skills with CD=0, each once (damage skills need enemy target; revive needs dead ally)
    for (const skill of p.role.skills) {
      if (skill.currentCooldown > 0) continue;
      const { tmpl } = getSkillTemplate(skill);
      if (!tmpl) continue;
      const needsDamageTarget =
        tmpl.targetType === "SingleOther" || tmpl.targetType === "MultipleOthers";
      const needsReviveTarget =
        tmpl.targetType === "DeadOnly" && tmpl.effectScriptId === "skill_revive";
      const reviveTargets = needsReviveTarget
        ? getValidReviveTargets(state, p.playerId)
        : [];
      let targetPlayerId: string | null;
      if (needsReviveTarget) {
        if (reviveTargets.length === 0) {
          targetPlayerId = null;
        } else {
          const livingTeammates = alive.filter(
            (q) => q.teamId === p.teamId && q.playerId !== p.playerId
          );
          const totalHp = livingTeammates.reduce((s, q) => s + q.role.currentHp, 0);
          const totalMax = livingTeammates.reduce((s, q) => s + q.role.maxHp, 0);
          const useReviveWhenTeamLow =
            livingTeammates.length === 0 || (totalMax > 0 && totalHp / totalMax < 0.5);
          targetPlayerId = useReviveWhenTeamLow
            ? reviveTargets[Math.floor(Math.random() * reviveTargets.length)].playerId
            : null;
        }
      } else {
        targetPlayerId =
          needsDamageTarget && damageTargets.length > 0
            ? pickBotTarget(damageTargets, humanPlayerId)
            : null;
      }
      if (needsReviveTarget && targetPlayerId === null) continue;
      actions.push({
        type: "skill",
        botId: p.playerId,
        skillTemplateId: skill.templateId,
        targetPlayerId,
      });
    }

    // 2) All cards in hand (damage cards need enemy target)
    for (const card of p.handCards) {
      const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
      const needsSingleTarget =
        tmpl &&
        (tmpl.effectScriptId === "card_damage_single" ||
          tmpl.effectScriptId === "card_piercing_damage_single" ||
          tmpl.effectScriptId === "card_damage_and_heal_self");
      const targetPlayerId =
        needsSingleTarget && damageTargets.length > 0
          ? pickBotTarget(damageTargets, humanPlayerId)
          : null;
      actions.push({
        type: "card",
        botId: p.playerId,
        cardInstanceId: card.instanceId,
        targetPlayerId,
      });
    }
  }

  // Dead Necromancers can use Raise Ally (revive from the grave)
  const dead = state.players.filter((p) => p.status === "Dead");
  for (const p of dead) {
    if (p.role.templateId !== "role_necromancer") continue;
    const raiseAlly = p.role.skills.find((s) => s.templateId === "skill_raise_ally");
    if (!raiseAlly || raiseAlly.currentCooldown > 0) continue;
    const reviveTargets = getValidReviveTargets(state, p.playerId);
    if (reviveTargets.length === 0) continue;
    const livingTeammates = alive.filter(
      (q) => q.teamId === p.teamId && q.playerId !== p.playerId
    );
    const totalHp = livingTeammates.reduce((s, q) => s + q.role.currentHp, 0);
    const totalMax = livingTeammates.reduce((s, q) => s + q.role.maxHp, 0);
    const useReviveWhenTeamLow =
      livingTeammates.length === 0 || (totalMax > 0 && totalHp / totalMax < 0.5);
    if (!useReviveWhenTeamLow) continue;
    actions.push({
      type: "skill",
      botId: p.playerId,
      skillTemplateId: "skill_raise_ally",
      targetPlayerId: reviveTargets[Math.floor(Math.random() * reviveTargets.length)].playerId,
    });
  }
  return actions;
}

/** Apply a single bot card play (removes card from bot hand and resolves effect). */
export function applySingleBotCard(
  state: GameState,
  botId: string,
  cardInstanceId: string,
  targetPlayerId?: string | null
): boolean {
  const bot = state.players.find((p) => p.playerId === botId);
  if (!bot || bot.status !== "Alive") return false;
  const idx = bot.handCards.findIndex((c) => c.instanceId === cardInstanceId);
  if (idx === -1) return false;
  const card = bot.handCards.splice(idx, 1)[0];
  const target =
    targetPlayerId &&
    state.players.find(
      (p) => p.playerId === targetPlayerId && p.status === "Alive"
    );
  resolveSimpleCardEffect(state, bot, card, target ?? undefined);
  state.deckState.discardPile.push(card);
  return true;
}

/** Apply a single bot skill use. */
export function applySingleBotSkill(
  state: GameState,
  botId: string,
  skillTemplateId: string,
  targetPlayerId?: string | null
): boolean {
  return useSkillForPlayer(state, botId, skillTemplateId, targetPlayerId ?? undefined);
}

/** Get skill description for log. */
export function getSkillEffectSummary(skillTemplateId: string): string {
  for (const role of ROLE_TEMPLATES) {
    const s = role.skills.find((sk) => sk.id === skillTemplateId);
    if (s) return s.description;
  }
  return "";
}

/** Call after all bot actions are processed to end the action phase. */
export function finishBotPhaseAndEndTurn(state: GameState) {
  endActionPhase(state);
}

/** Get short effect summary for a card (for log). */
export function getCardEffectSummary(cardTemplateId: string): string {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
  if (!tmpl) return "";
  return tmpl.description;
}

/** Check if a card is defensive (can be played when you are the target of an attack). */
export function isCardDefensive(cardTemplateId: string): boolean {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
  if (!tmpl) return false;
  if (tmpl.category === "SelfDefence") return true;
  const id = tmpl.effectScriptId;
  return (
    id === "card_shield_self" ||
    id === "card_heal_self" ||
    id === "card_one_hit_immunity" ||
    id === "card_damage_reduction" ||
    id === "card_hp_to_shield" ||
    id === "card_cleanse_and_heal"
  );
}

/** Check if a skill is defensive. */
export function isSkillDefensive(skillTemplateId: string): boolean {
  for (const role of ROLE_TEMPLATES) {
    const s = role.skills.find((sk) => sk.id === skillTemplateId);
    if (s) return s.category === "SelfDefence" || s.targetType === "Self";
  }
  return false;
}

/** If target is a bot and has a defensive card or off-CD defensive skill, use one at random before taking damage. Returns what was used for logging. */
export function tryBotDefend(
  state: GameState,
  targetPlayerId: string
): { defended: boolean; usedCardName?: string; usedSkillName?: string } {
  const target = state.players.find(
    (p) => p.playerId === targetPlayerId && p.status === "Alive"
  );
  if (!target || !target.isBot) return { defended: false };

  const defensiveCards = target.handCards.filter((c) =>
    isCardDefensive(c.templateId)
  );
  const defensiveSkills = target.role.skills.filter(
    (s) => isSkillDefensive(s.templateId) && s.currentCooldown === 0
  );

  if (defensiveCards.length === 0 && defensiveSkills.length === 0) {
    return { defended: false };
  }

  const useCard =
    defensiveCards.length > 0 &&
    (defensiveSkills.length === 0 || Math.random() < 0.5);

  if (useCard && defensiveCards.length > 0) {
    const card =
      defensiveCards[Math.floor(Math.random() * defensiveCards.length)];
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    const name = tmpl?.name ?? card.templateId;
    const ok = playCardForPlayer(state, target.playerId, card.instanceId);
    if (ok) return { defended: true, usedCardName: name };
    return { defended: false };
  }

  if (defensiveSkills.length > 0) {
    const skill =
      defensiveSkills[Math.floor(Math.random() * defensiveSkills.length)];
    const ok = useSkillForPlayer(state, target.playerId, skill.templateId);
    if (ok) {
      const { tmpl } = getSkillTemplate(skill);
      return { defended: true, usedSkillName: tmpl?.name ?? skill.templateId };
    }
    return { defended: false };
  }

  return { defended: false };
}

/** Bots play one random card each (optionally skipping the human), then end the action phase. Kept for backward compatibility. */
export function resolveBotsAndEndActionPhase(
  state: GameState,
  humanPlayerId?: string,
  onBotPlay?: (player: PlayerInGame, card: CardInstance) => void
) {
  const alive = getAlivePlayers(state);
  for (const p of alive) {
    if (humanPlayerId && p.playerId === humanPlayerId) continue;
    if (p.handCards.length === 0) continue;
    const idx = Math.floor(Math.random() * p.handCards.length);
    const card = p.handCards.splice(idx, 1)[0];
    resolveSimpleCardEffect(state, p, card);
    if (onBotPlay) {
      onBotPlay(p, card);
    }
    state.deckState.discardPile.push(card);
  }
  endActionPhase(state);
}

/** When game would otherwise end, revive one dead Necromancer with Raise Ally off CD so we do not end prematurely. Called only when wouldEnd is true. */
function processPendingNecromancerRevives(
  state: GameState,
  wouldEnd: { teamWiped: boolean } | { personalOneLeft: boolean }
): void {
  if (state.gameMode === "team" && "teamWiped" in wouldEnd && wouldEnd.teamWiped) {
    const alive = getAlivePlayers(state);
    const teamAAlive = alive.some((p) => p.teamId === "teamA");
    const teamBAlive = alive.some((p) => p.teamId === "teamB");
    const wipedTeamId = !teamAAlive ? "teamA" : "teamB";
    const deadNecro = state.players.find(
      (p) =>
        p.status === "Dead" &&
        p.teamId === wipedTeamId &&
        p.role.templateId === "role_necromancer"
    );
    const raiseAlly = deadNecro?.role.skills.find(
      (s) => s.templateId === "skill_raise_ally" && s.currentCooldown === 0
    );
    if (deadNecro && raiseAlly) {
      revivePlayer(state, deadNecro, undefined, true);
      const { tmpl } = getSkillTemplate(raiseAlly);
      const levelCfg = tmpl?.levelConfigs.find(
        (c) => c.level === raiseAlly.currentLevel
      );
      raiseAlly.currentCooldown = Math.max(
        1,
        levelCfg?.cooldown ?? tmpl?.baseCooldown ?? 1
      );
    }
    return;
  }
  if (
    state.gameMode === "personal" &&
    "personalOneLeft" in wouldEnd &&
    wouldEnd.personalOneLeft
  ) {
    const deadNecro = state.players.find(
      (p) =>
        p.status === "Dead" && p.role.templateId === "role_necromancer"
    );
    const raiseAlly = deadNecro?.role.skills.find(
      (s) => s.templateId === "skill_raise_ally" && s.currentCooldown === 0
    );
    if (deadNecro && raiseAlly) {
      revivePlayer(state, deadNecro, undefined, true);
      const { tmpl } = getSkillTemplate(raiseAlly);
      const levelCfg = tmpl?.levelConfigs.find(
        (c) => c.level === raiseAlly.currentLevel
      );
      raiseAlly.currentCooldown = Math.max(
        1,
        levelCfg?.cooldown ?? tmpl?.baseCooldown ?? 1
      );
    }
  }
}

export function isGameOver(state: GameState): boolean {
  if (state.gameMode === "team") {
    let alive = getAlivePlayers(state);
    let teamAAlive = alive.some((p) => p.teamId === "teamA");
    let teamBAlive = alive.some((p) => p.teamId === "teamB");
    if (!teamAAlive || !teamBAlive) {
      processPendingNecromancerRevives(state, { teamWiped: true });
      alive = getAlivePlayers(state);
      teamAAlive = alive.some((p) => p.teamId === "teamA");
      teamBAlive = alive.some((p) => p.teamId === "teamB");
    }
    return !teamAAlive || !teamBAlive;
  }
  if (state.alivePlayerCount <= 1) {
    processPendingNecromancerRevives(state, { personalOneLeft: true });
  }
  return state.alivePlayerCount <= 1;
}

export function computeWinners(state: GameState): string[] {
  if (!isGameOver(state)) return [];
  const alive = getAlivePlayers(state);
  if (state.gameMode === "team") {
    const winningTeam =
      alive.length > 0 ? alive[0].teamId : undefined;
    state.winnerPlayerIds = state.players
      .filter((p) => p.teamId === winningTeam)
      .map((p) => p.playerId);
    return state.winnerPlayerIds;
  }
  state.winnerPlayerIds = alive.map((p) => p.playerId);
  return state.winnerPlayerIds;
}

