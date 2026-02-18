/**
 * 用户状态：登录、游戏币、已解锁英雄、对局数、排位
 * 使用 localStorage 持久化（无后端时为模拟数据）
 */
const STORAGE_KEY = "star_arena_user";

const DEFAULT_UNLOCKED_IDS = [
  "role_flame_assassin",
  "role_iron_guardian",
  "role_shadow_mage",
];

/** 兑换码正确时解锁的角色（神将） */
export const DIVINE_GENERAL_ROLE_ID = "role_divine_general";
const REDEEM_CODE = "孙圣毓真帅";

/** 排位阶层配置：名称, 专属emoji, 等级数, 每级所需经验 */
export const RANK_TIERS: { name: string; emoji: string; levels: number; xpPerLevel: number }[] = [
  { name: "Black Dirt", emoji: "🌑", levels: 3, xpPerLevel: 5 },
  { name: "Plank Wood", emoji: "🪵", levels: 3, xpPerLevel: 10 },
  { name: "Hard Stone", emoji: "🪨", levels: 3, xpPerLevel: 15 },
  { name: "Melted Iron", emoji: "🔥", levels: 3, xpPerLevel: 20 },
  { name: "Undefeatable Diamond", emoji: "💎", levels: 5, xpPerLevel: 20 },
  { name: "Legendary Bedrock", emoji: "🏔️", levels: 10, xpPerLevel: 20 },
  { name: "Godly StarStone", emoji: "⭐", levels: 0, xpPerLevel: 0 },
];

export interface UserState {
  isLoggedIn: boolean;
  /** 局内显示的用户名（替代 Player 1） */
  username?: string;
  unlockedRoleIds: string[];
  gamesPlayed: number;
  heroesUnlockedViaGames: number;
  /** 个人模式最高到达的阶位索引 */
  highestPersonalTierIndex: number;
  /** 团队模式最高到达的阶位索引 */
  highestTeamTierIndex: number;
  /** 个人模式经验 */
  personalXP: number;
  /** 团队模式经验 */
  teamXP: number;
  /** Godly StarStone 后个人模式胜场 */
  personalGodlyWins: number;
  /** Godly StarStone 后团队模式胜场 */
  teamGodlyWins: number;
  /** 神将已隐藏：不显示且不可选，需再次输入兑换码才能显示 */
  divineGeneralHidden?: boolean;
}

const DEFAULT_STATE: UserState = {
  isLoggedIn: false,
  username: "Player 1",
  unlockedRoleIds: [...DEFAULT_UNLOCKED_IDS],
  gamesPlayed: 0,
  heroesUnlockedViaGames: 0,
  highestPersonalTierIndex: 0,
  highestTeamTierIndex: 0,
  personalXP: 0,
  teamXP: 0,
  personalGodlyWins: 0,
  teamGodlyWins: 0,
};

function load(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const merged: UserState = {
      ...DEFAULT_STATE,
      ...parsed,
      username: typeof parsed?.username === "string" ? parsed.username : DEFAULT_STATE.username,
      unlockedRoleIds: Array.isArray(parsed?.unlockedRoleIds)
        ? parsed.unlockedRoleIds
        : [...DEFAULT_UNLOCKED_IDS],
      divineGeneralHidden: parsed?.divineGeneralHidden === true,
    };
    // Ensure numeric fields are numbers (JSON may have stringified them)
    merged.personalXP = Math.max(0, Number(merged.personalXP) || 0);
    merged.teamXP = Math.max(0, Number(merged.teamXP) || 0);
    merged.gamesPlayed = Math.max(0, Number(merged.gamesPlayed) || 0);
    merged.heroesUnlockedViaGames = Math.max(0, Number(merged.heroesUnlockedViaGames) || 0);
    merged.highestPersonalTierIndex = Math.max(0, Number(merged.highestPersonalTierIndex) || 0);
    merged.highestTeamTierIndex = Math.max(0, Number(merged.highestTeamTierIndex) || 0);
    merged.personalGodlyWins = Math.max(0, Number(merged.personalGodlyWins) || 0);
    merged.teamGodlyWins = Math.max(0, Number(merged.teamGodlyWins) || 0);
    return merged;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

/** Re-load state from localStorage (e.g. after refresh or to sync from another tab). Call on app mount so UI shows persisted data. */
export function reloadFromStorage(): UserState {
  state = load();
  return state;
}

function save(s: UserState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {}
}

let state = load();

export function getUserState(): UserState {
  return state;
}

export function setUserState(partial: Partial<UserState>) {
  state = { ...state, ...partial };
  save(state);
  return state;
}

export function login() {
  setUserState({ isLoggedIn: true });
}

/** 对局结束：+1 对局数，并更新排位经验。Duel Arena (1v1) 无段位无 XP；Personal Duel (Solo) 用个人段位；team 用团队段位。quitMidGame: 中途重启/退出，固定 -20 XP。 */
export function onGameEnd(payload: {
  gameMode: "personal" | "team";
  humanWon: boolean;
  humanDiedFirst: boolean;
  humanKills: number;
  /** When true (restart/exit mid-game while alive), XP is always -20 regardless of kills. */
  quitMidGame?: boolean;
  /** Duel Arena 1v1: no ranks, no XP. Personal Duel (Solo) has ranks. */
  isDuelArena?: boolean;
}) {
  const { gameMode, humanWon, humanDiedFirst, humanKills, quitMidGame, isDuelArena } = payload;
  state = { ...state, gamesPlayed: state.gamesPlayed + 1 };

  if (isDuelArena) {
    // Duel Arena (1v1): no XP, no ranks
    save(state);
    return;
  }

  const xp =
    quitMidGame
      ? -20
      : humanWon
        ? 10 + 10 * humanKills + 5 * humanKills
        : (humanDiedFirst ? -20 : -10) + 5 * humanKills;

  if (gameMode === "personal") {
    // Personal Duel (Solo): personal rank and XP
    const beforeXP = state.personalXP;
    const { tierIndex: beforeTier } = xpToRank(beforeXP);
    const isGodly = beforeTier >= RANK_TIERS.length - 1;
    state.personalXP = Math.max(0, state.personalXP + xp);
    const { tierIndex: afterTier } = xpToRank(state.personalXP);
    if (afterTier > state.highestPersonalTierIndex) {
      state.highestPersonalTierIndex = afterTier;
    }
    if (isGodly && humanWon) state.personalGodlyWins += 1;
  } else {
    // Team: team rank and XP
    const beforeXP = state.teamXP;
    const { tierIndex: beforeTier } = xpToRank(beforeXP);
    const isGodly = beforeTier >= RANK_TIERS.length - 1;
    state.teamXP = Math.max(0, state.teamXP + xp);
    const { tierIndex: afterTier } = xpToRank(state.teamXP);
    if (afterTier > state.highestTeamTierIndex) {
      state.highestTeamTierIndex = afterTier;
    }
    if (isGodly && humanWon) state.teamGodlyWins += 1;
  }
  save(state);
}

function xpToRank(xp: number): { tierIndex: number; level: number; xpInTier: number } {
  let remaining = xp;
  for (let t = 0; t < RANK_TIERS.length; t++) {
    const tier = RANK_TIERS[t];
    if (tier.levels === 0) return { tierIndex: t, level: 1, xpInTier: 0 };
    const tierTotal = tier.levels * tier.xpPerLevel;
    if (remaining < tierTotal) {
      const level = Math.floor(remaining / tier.xpPerLevel) + 1;
      const xpInTier = remaining % tier.xpPerLevel;
      return { tierIndex: t, level: Math.min(level, tier.levels), xpInTier };
    }
    remaining -= tierTotal;
  }
  return {
    tierIndex: RANK_TIERS.length - 1,
    level: 1,
    xpInTier: 0,
  };
}

export interface RankInfo {
  tierName: string;
  tierEmoji: string;
  level: number;
  maxLevel: number;
  xpInLevel: number;
  xpPerLevel: number;
  totalXP: number;
  isGodly: boolean;
  godlyWins: number;
}

export function getRankInfo(mode: "personal" | "team"): RankInfo {
  const xp = mode === "personal" ? state.personalXP : state.teamXP;
  const godlyWins = mode === "personal" ? state.personalGodlyWins : state.teamGodlyWins;
  let total = 0;
  for (let t = 0; t < RANK_TIERS.length - 1; t++) {
    const tier = RANK_TIERS[t];
    const tierTotal = tier.levels * tier.xpPerLevel;
    if (total + tierTotal > xp) {
      const xpInTier = xp - total;
      const level = Math.min(Math.floor(xpInTier / tier.xpPerLevel) + 1, tier.levels);
      const xpInLevel = xpInTier % tier.xpPerLevel;
      return {
        tierName: tier.name,
        tierEmoji: tier.emoji,
        level,
        maxLevel: tier.levels,
        xpInLevel,
        xpPerLevel: tier.xpPerLevel,
        totalXP: xp,
        isGodly: false,
        godlyWins: 0,
      };
    }
    total += tierTotal;
  }
  return {
    tierName: RANK_TIERS[RANK_TIERS.length - 1].name,
    tierEmoji: RANK_TIERS[RANK_TIERS.length - 1].emoji,
    level: godlyWins,
    maxLevel: 0,
    xpInLevel: 0,
    xpPerLevel: 0,
    totalXP: xp,
    isGodly: true,
    godlyWins,
  };
}

export function isRoleUnlocked(roleId: string): boolean {
  return state.unlockedRoleIds.includes(roleId);
}

/** 神将是否处于隐藏状态（隐藏后不可见不可用，需再次兑换码显示） */
export function isDivineGeneralHidden(): boolean {
  return state.divineGeneralHidden === true;
}

/** 神将是否可见且可选（已兑换且未隐藏） */
export function isDivineGeneralVisible(): boolean {
  return state.unlockedRoleIds.includes(DIVINE_GENERAL_ROLE_ID) && !state.divineGeneralHidden;
}

/** 隐藏神将：从角色列表移除，需再次输入兑换码才能显示 */
export function hideDivineGeneral(): void {
  state = { ...state, divineGeneralHidden: true };
  save(state);
}

/** 免费解锁次数 = 每10局1次 + 每升一阶1次（个人+团队） */
export function getFreeUnlockTokens(): number {
  const gameTokens = Math.floor(state.gamesPlayed / 10);
  const rankTokens = state.highestPersonalTierIndex + state.highestTeamTierIndex;
  return Math.max(0, gameTokens + rankTokens - state.heroesUnlockedViaGames);
}

/** 使用免费解锁（10局游戏或段位提升可得） */
export function unlockRoleWithGames(roleId: string): boolean {
  const tokens = getFreeUnlockTokens();
  if (tokens <= 0 || state.unlockedRoleIds.includes(roleId)) return false;
  state = {
    ...state,
    unlockedRoleIds: [...state.unlockedRoleIds, roleId],
    heroesUnlockedViaGames: state.heroesUnlockedViaGames + 1,
  };
  save(state);
  return true;
}

/** 兑换码兑换：正确则解锁神将并显示（若已隐藏则再次显示）返回 true */
export function redeemCode(code: string): boolean {
  if (code.trim() !== REDEEM_CODE) return false;
  const had = state.unlockedRoleIds.includes(DIVINE_GENERAL_ROLE_ID);
  state = {
    ...state,
    unlockedRoleIds: had ? state.unlockedRoleIds : [...state.unlockedRoleIds, DIVINE_GENERAL_ROLE_ID],
    divineGeneralHidden: false,
  };
  save(state);
  return true;
}
