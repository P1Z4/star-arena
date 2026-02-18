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
/** 排位阶层配置：名称, 专属emoji, 等级数, 每级所需经验 */
const RANK_TIERS = [
    { name: "Black Dirt", emoji: "🌑", levels: 3, xpPerLevel: 5 },
    { name: "Plank Wood", emoji: "🪵", levels: 3, xpPerLevel: 10 },
    { name: "Hard Stone", emoji: "🪨", levels: 3, xpPerLevel: 15 },
    { name: "Melted Iron", emoji: "🔥", levels: 3, xpPerLevel: 20 },
    { name: "Undefeatable Diamond", emoji: "💎", levels: 5, xpPerLevel: 20 },
    { name: "Legendary Bedrock", emoji: "🏔️", levels: 10, xpPerLevel: 20 },
    { name: "Godly StarStone", emoji: "⭐", levels: 0, xpPerLevel: 0 },
];
const DEFAULT_STATE = {
    isLoggedIn: false,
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
function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return { ...DEFAULT_STATE };
        const parsed = JSON.parse(raw);
        return {
            ...DEFAULT_STATE,
            ...parsed,
            unlockedRoleIds: parsed.unlockedRoleIds ?? [...DEFAULT_UNLOCKED_IDS],
        };
    }
    catch {
        return { ...DEFAULT_STATE };
    }
}
function save(s) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    }
    catch { }
}
let state = load();
export function getUserState() {
    return state;
}
export function setUserState(partial) {
    state = { ...state, ...partial };
    save(state);
    return state;
}
export function login() {
    setUserState({ isLoggedIn: true });
}
/** 对局结束：+1 对局数，并更新排位经验 */
export function onGameEnd(payload) {
    const { gameMode, humanWon, humanDiedFirst, humanKills } = payload;
    state = { ...state, gamesPlayed: state.gamesPlayed + 1 };
    let xp = humanWon ? 10 + 10 * humanKills : -10;
    if (!humanWon && humanDiedFirst)
        xp -= 10;
    if (gameMode === "personal") {
        const beforeXP = state.personalXP;
        const { tierIndex: beforeTier } = xpToRank(beforeXP);
        const isGodly = beforeTier >= RANK_TIERS.length - 1;
        state.personalXP = Math.max(0, state.personalXP + xp);
        const { tierIndex: afterTier } = xpToRank(state.personalXP);
        if (afterTier > state.highestPersonalTierIndex) {
            state.highestPersonalTierIndex = afterTier;
        }
        if (isGodly && humanWon)
            state.personalGodlyWins += 1;
    }
    else {
        const beforeXP = state.teamXP;
        const { tierIndex: beforeTier } = xpToRank(beforeXP);
        const isGodly = beforeTier >= RANK_TIERS.length - 1;
        state.teamXP = Math.max(0, state.teamXP + xp);
        const { tierIndex: afterTier } = xpToRank(state.teamXP);
        if (afterTier > state.highestTeamTierIndex) {
            state.highestTeamTierIndex = afterTier;
        }
        if (isGodly && humanWon)
            state.teamGodlyWins += 1;
    }
    save(state);
}
function xpToRank(xp) {
    let remaining = xp;
    for (let t = 0; t < RANK_TIERS.length; t++) {
        const tier = RANK_TIERS[t];
        if (tier.levels === 0)
            return { tierIndex: t, level: 1, xpInTier: 0 };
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
export function getRankInfo(mode) {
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
export function isRoleUnlocked(roleId) {
    return state.unlockedRoleIds.includes(roleId);
}
/** 免费解锁次数 = 每10局1次 + 每升一阶1次（个人+团队） */
export function getFreeUnlockTokens() {
    const gameTokens = Math.floor(state.gamesPlayed / 10);
    const rankTokens = state.highestPersonalTierIndex + state.highestTeamTierIndex;
    return Math.max(0, gameTokens + rankTokens - state.heroesUnlockedViaGames);
}
/** 使用免费解锁（10局游戏或段位提升可得） */
export function unlockRoleWithGames(roleId) {
    const tokens = getFreeUnlockTokens();
    if (tokens <= 0 || state.unlockedRoleIds.includes(roleId))
        return false;
    state = {
        ...state,
        unlockedRoleIds: [...state.unlockedRoleIds, roleId],
        heroesUnlockedViaGames: state.heroesUnlockedViaGames + 1,
    };
    save(state);
    return true;
}
