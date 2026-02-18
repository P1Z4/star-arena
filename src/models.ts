export type PhaseType = "Draw" | "SkillUpgrade" | "Action" | "Result";

export type PlayerStatus = "Alive" | "Dead" | "Escaped" | "Disconnected";

export type SkillCategory = "Damage" | "Buff" | "Control" | "SelfDefence" | "Mixed";

export type CardCategory = SkillCategory;

export type TargetType =
  | "Self"
  | "SingleOther"
  | "MultipleOthers"
  | "AllOthers"
  | "Any"
  | "DeadOnly";

export interface SkillLevelConfig {
  level: number;
  cooldown: number;
  powerValue: number;
  extraParams?: Record<string, number | string | boolean>;
}

export interface SkillTemplate {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  baseCooldown: number;
  maxLevel: number;
  levelConfigs: SkillLevelConfig[];
  targetType: TargetType;
  canTargetDead: boolean;
  effectScriptId: string;
}

export interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  maxHp: number; // 5–8
  skills: SkillTemplate[];
  powerRating: number;
  tags: string[];
}

export interface SkillInstance {
  templateId: string;
  currentLevel: number;
  currentCooldown: number;
  timesUsed: number;
}

export interface RoleInstance {
  templateId: string;
  currentHp: number;
  maxHp: number;
  /** Current shield value; damage is absorbed from shield before HP. */
  shield: number;
  skills: SkillInstance[];
  /** One-time: next instance of damage is reduced by this percent (0–100). Cleared after applied. */
  nextDamageReductionPercent?: number;
  /** One-time: next instance of damage is fully ignored. Cleared after applied. */
  ignoreNextDamage?: boolean;
  /** One-time: if next damage would kill, survive at 1 HP instead. Cleared after applied. */
  ignoreNextLethal?: boolean;
}

export interface CardTemplate {
  id: string;
  name: string;
  description: string;
  category: CardCategory;
  effectScriptId: string;
  baseParams: Record<string, number | string | boolean>;
  tags: string[];
}

export interface CardInstance {
  instanceId: string;
  templateId: string;
}

export interface PlayerInGame {
  playerId: string;
  seatNumber: number;
  status: PlayerStatus;
  role: RoleInstance;
  handCards: CardInstance[];
  totalUsedSkillPoints: number;
  damageThisTurn: number;
  damageLastTurn: number;
  isBot: boolean;
  /** 局内显示名：玩家为用户名，Bot 为当局随机名 */
  displayName?: string;
  /** 本局累计造成伤害（用于结算） */
  totalDamageDealt?: number;
  /** 本局累计受到伤害（用于结算） */
  totalDamageReceived?: number;
  /** 本局击杀数（造成致命伤害次数） */
  kills?: number;
  /** Skill points to allocate this upgrade phase (human only when phase is SkillUpgrade). */
  pendingSkillPoints?: number;
  /** Team id in team duel mode (e.g. "teamA", "teamB"). P1–P4 = teamA, P5–P8 = teamB. */
  teamId?: string;
}

export interface DeckState {
  drawPile: CardInstance[];
  discardPile: CardInstance[];
}

export type GameMode = "personal" | "team";

export interface GameState {
  gameId: string;
  players: PlayerInGame[];
  currentTurn: number;
  currentPhase: PhaseType;
  phaseRemainingTimeMs: number;
  deckState: DeckState;
  alivePlayerCount: number;
  winnerPlayerIds: string[];
  /** "personal" = 8 independent players; "team" = 2 teams of 4, win by eliminating enemy team. */
  gameMode: GameMode;
  /** 超过3回合后已应用过一次的加成（技能等级上限10、全员最大血量+5、护盾+5） */
  round3BonusApplied?: boolean;
  /** 死亡顺序（第一个死的排最前） */
  deathOrder?: string[];
  /** 最近一次复活（用于 UI 显示）；展示后应由 UI 清除 */
  lastRevive?: { targetPlayerId: string; sourcePlayerId: string };
  /** Raise Ally 复活后本回合内免疫伤害；下回合 Draw 时清除 */
  damageImmuneUntilEndOfTurn?: string[];
}

