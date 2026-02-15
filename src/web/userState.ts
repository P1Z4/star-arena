/**
 * 用户状态：登录、游戏币、已解锁英雄、对局数
 * 使用 localStorage 持久化（无后端时为模拟数据）
 */
const STORAGE_KEY = "star_arena_user";

const DEFAULT_UNLOCKED_IDS = [
  "role_flame_assassin",
  "role_iron_guardian",
  "role_shadow_mage",
];

export interface UserState {
  isLoggedIn: boolean;
  /** 游戏货币 */
  currency: number;
  /** 已解锁英雄 id */
  unlockedRoleIds: string[];
  /** 累计对局数（用于 50 局解锁） */
  gamesPlayed: number;
  /** 通过游戏解锁的英雄数（用于计算免费解锁次数） */
  heroesUnlockedViaGames: number;
}

const DEFAULT_STATE: UserState = {
  isLoggedIn: false,
  currency: 0,
  unlockedRoleIds: [...DEFAULT_UNLOCKED_IDS],
  gamesPlayed: 0,
  heroesUnlockedViaGames: 0,
};

function load(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      isLoggedIn: parsed.isLoggedIn ?? false,
      currency: parsed.currency ?? 0,
      unlockedRoleIds: parsed.unlockedRoleIds ?? [...DEFAULT_UNLOCKED_IDS],
      gamesPlayed: parsed.gamesPlayed ?? 0,
      heroesUnlockedViaGames: parsed.heroesUnlockedViaGames ?? 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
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

export function addCurrency(amount: number) {
  state = { ...state, currency: state.currency + amount };
  save(state);
  return state.currency;
}

/** 对局结束：+1 对局数 */
export function onGameEnd() {
  state = { ...state, gamesPlayed: state.gamesPlayed + 1 };
  save(state);
}

export function isRoleUnlocked(roleId: string): boolean {
  return state.unlockedRoleIds.includes(roleId);
}

/** 免费解锁次数（每 50 局 1 次） */
export function getFreeUnlockTokens(): number {
  return Math.floor(state.gamesPlayed / 50) - state.heroesUnlockedViaGames;
}

/** 使用货币解锁英雄，成功返回 true */
export function unlockRoleWithCurrency(roleId: string): boolean {
  const cost = 1280;
  if (state.currency < cost || state.unlockedRoleIds.includes(roleId))
    return false;
  state = {
    ...state,
    currency: state.currency - cost,
    unlockedRoleIds: [...state.unlockedRoleIds, roleId],
  };
  save(state);
  return true;
}

/** 使用 50 局免费解锁，成功返回 true */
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
