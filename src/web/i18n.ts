/**
 * i18n: zh (中文) and en (English).
 * - When language is English: all UI, card names, hero names in English.
 * - When language is Chinese: all UI, card names, hero names in Chinese.
 */
import { ROLE_TEMPLATES } from "../data/characters";
import { CARD_TEMPLATES } from "../data/cards";

export type Lang = "zh" | "en";

const ui: Record<Lang, Record<string, string>> = {
  zh: {
    appTitle: "星环竞技场",
    loginPrompt: "请登录后开始游戏",
    loginPhone: "手机号登录",
    loginEmail: "邮箱登录",
    loginWechat: "微信登录",
    loginGuest: "快速体验（游客）",
    recharge: "充值",
    settings: "设置",
    close: "关闭",
    confirm: "确定",
    back: "返回",
    helpTitle: "规则与手牌说明",
    allCardsTitle: "全部手牌（名称 · 效果）",
    maxHp: "最大血量",
    skillsTitle: "技能（CD 与效果）",
    cdTurns: "CD",
    maxLevel: "最高等级",
    backToList: "返回列表",
    lockAndEnter: "锁定并进入游戏",
    freeUnlock: "免费解锁（10局/段位提升）",
    freeUnlockRemain: "剩余",
    times: "次",
    personalDuel: "个人对决",
    teamDuel: "团队对决",
    duelArena: "决斗场",
    duelLobbyTitle: "1v1 决斗",
    duelAddOpponent: "点击加号选择对手",
    duelSelectBot: "选择 Bot",
    duelOnlinePlayers: "在线玩家",
    duelStartMatch: "开始对局",
    duelInviteMessage: "来不来单挑？",
    duelAccept: "好",
    duelReject: "拒绝",
    duelKickedOut: "您已被踢出房间",
    selectMode: "选择对战模式，然后挑选你的英雄",
    personalDuelDesc: "个人：4 人混战，最后存活者胜。团队：4v4，消灭对方全队即胜。",
    teamRank: "团队排行 · 点击查看全部",
    personalRank: "个人排行 · 点击查看全部",
    soloNoRank: "无段位",
    wins: "胜场",
    allRanksTitle: "全部段位与奖励",
    rankRewardDesc: "每达到一个新段位即可获得 免费解锁角色 x1，自动加入可用次数。",
    levelRange: "Lv.1～",
    winCount: "胜场计数",
    rewardUnlock: "达到奖励：免费解锁角色 x1",
    personal: "个人",
    team: "团队",
    reached: "已达成",
    notReached: "未达成",
    skills: "技能",
    rechargeUnavailable: "暂时无法充值",
    rechargeComing: "充值功能即将开放，敬请期待。",
    languageLabel: "语言 / Language",
    languageRecommend: "推荐使用英文",
    bgColor: "背景颜色",
    mouseSensitivity: "鼠标灵敏度",
    bgDefault: "默认 (深蓝灰)",
    bgWarm: "暖色 (棕褐)",
    bgBlue: "蓝色",
    bgPurple: "紫色",
    announcement1: "星环竞技场测试修改服已上线！超多英雄等你解锁！",
    announcement2: "Necromancer优化，技能新效果等你解锁！",
    characterSelectTeam: "团队对决 · 选择角色",
    characterSelectPersonal: "个人对决 · 选择角色",
    characterSelectDuel: "1v1 决斗 · 选择角色",
    unlockHint: "已解锁角色可进入游戏；未解锁可查看技能，每 10 局或段位提升可免费解锁",
    round4Awakening: "第4回合 · 觉醒开始",
    botActing: "行动阶段 — Bot 行动中…",
    awakeningTitle: "第3回合觉醒角色",
    awakeningDesc: "技能等级上限提升至10，全员最大血量+5、护盾+5",
    start: "开始",
    gameOverTeamWin: "游戏结束，你的队伍获胜！",
    gameOverTeamLose: "游戏结束，敌方队伍获胜！",
    gameOverPersonalWin: "游戏结束，你赢了！",
    gameOverPersonalLose: "游戏结束，你输了。",
    takeHit: "承受伤害",
    defenseHint: "使用防御牌或防御技能格挡，或点击「承受」接受伤害（承受不会消耗手牌或技能）。",
    usedDefenseCard: "成功用",
    blocked: "阻挡住了",
    attack: "发动",
    backShort: "返回",
    deadNoHand: "已阵亡，无法使用手牌。",
    deadNoHandOrSkill: "已阵亡，无法使用手牌与技能。",
    youAreUnderAttack: "你正在被攻击",
    usedOnYou: "对你使用了",
    unknown: "未知",
    restartConfirm: "确定要重新开始吗？",
    restartDesc: "当前对局将结束，返回模式选择界面。",
    restartBtn: "重新开始",
    cancel: "取消",
    settlementTitle: "本局结算",
    kills: "击杀数",
    damageDealt: "造成伤害",
    damageReceived: "受到伤害",
    rank: "段位",
    xpThisGame: "本局经验",
    gameEnded: "本局已结束",
    settlement: "结算",
    enterActionPhase: "进入行动阶段",
    exitGame: "退出游戏",
    skillUpgradePhase: "技能升级阶段 · 剩余点数：",
    languageOptionZh: "中文",
    languageOptionEn: "English",
    upgradeLabel: "+1 升级",
    confirmEnterActionPhase: "确认并进入行动阶段",
    skillUpgradeWaitForOthers: "等待其他玩家行动…",
    teamDuelShort: "· 团队对决",
    turnLabel: "回合",
    phaseLabel: "阶段",
    coreName: "源能之核",
    shieldShort: " · 盾",
    handCards: "手牌",
    handCardsLocked: "（技能加点阶段不可使用）",
    handEmpty: "手牌为空",
    endTurn: "结束回合",
    roleSkills: "角色技能",
    skillTargetHint: "点击技能后点选目标",
    battleLog: "战报",
    noLog: "暂无记录",
    speedUpHint: "按 Space 加速 Bot 出牌",
    speedUpOn: "加速中",
    speedUpOff: "正常速度",
    redeemCodeTitle: "兑换码",
    redeemCodePlaceholder: "输入兑换码",
    redeemCodeButton: "确认",
    redeemCodeSuccess: "兑换成功！已解锁角色「神将」。",
    redeemCodeInvalid: "兑换码无效。",
    hideDivineGeneral: "隐藏",
    hideDivineGeneralHint: "隐藏后角色将不再显示，需再次输入兑换码才能显示",
    usernameLabel: "用户名",
    usernamePlaceholder: "局内显示名称",
    statusEscaped: "已逃脱",
    loadingPreparing: "准备战斗中…",
    loadingFactChars: "星界竞技场共有 {count} 名可选角色。",
    loadingFactCards: "对局中有 {count} 种不同的卡牌。",
    loadingFactRound4: "团队模式第 4 回合起将解锁更强力的进攻牌。",
    loadingFactNecro: "死灵术士在阵亡后仍可使用「复活队友」从坟墓中施放。",
    loadingFactEscape: "每回合最多有一名 Bot 有概率选择逃脱战局。",
  },
  en: {
    appTitle: "Star Arena",
    loginPrompt: "Please log in to start",
    loginPhone: "Phone",
    loginEmail: "Email",
    loginWechat: "WeChat",
    loginGuest: "Quick play (Guest)",
    recharge: "Recharge",
    settings: "Settings",
    close: "Close",
    confirm: "OK",
    back: "Back",
    helpTitle: "Rules & Cards",
    allCardsTitle: "All cards (name · effect)",
    maxHp: "Max HP",
    skillsTitle: "Skills (CD & effect)",
    cdTurns: "CD",
    maxLevel: "Max level",
    backToList: "Back to list",
    lockAndEnter: "Lock & enter game",
    freeUnlock: "Free unlock (10 games / rank up)",
    freeUnlockRemain: "remaining",
    times: "",
    personalDuel: "Personal Duel",
    teamDuel: "Team Duel",
    duelArena: "Duel Arena",
    duelLobbyTitle: "1v1 Duel",
    duelAddOpponent: "Tap + to choose opponent",
    duelSelectBot: "Select Bot",
    duelOnlinePlayers: "Online players",
    duelStartMatch: "Start match",
    duelInviteMessage: "Wanna 1v1?",
    duelAccept: "OK",
    duelReject: "Decline",
    duelKickedOut: "You have been removed from the room",
    selectMode: "Choose mode, then pick your hero",
    personalDuelDesc: "Personal: 4-player battle, last standing wins. Team: 4v4, eliminate the enemy team.",
    teamRank: "Team rank · View all",
    personalRank: "Personal rank · View all",
    soloNoRank: "No rank",
    wins: "Wins",
    allRanksTitle: "All ranks & rewards",
    rankRewardDesc: "Each new rank grants 1 free role unlock.",
    levelRange: "Lv.1–",
    winCount: "Win count",
    rewardUnlock: "Reward: 1 free role unlock",
    personal: "Personal",
    team: "Team",
    reached: "Reached",
    notReached: "Not reached",
    skills: "Skills",
    rechargeUnavailable: "Recharge unavailable",
    rechargeComing: "Coming soon.",
    languageLabel: "Language",
    languageRecommend: "Recommended: English",
    bgColor: "Background",
    mouseSensitivity: "Mouse sensitivity",
    bgDefault: "Default",
    bgWarm: "Warm",
    bgBlue: "Blue",
    bgPurple: "Purple",
    announcement1: "Star Arena test server is live! Unlock many heroes!",
    announcement2: "Necromancer updated, new skill effects to unlock!",
    characterSelectTeam: "Team Duel · Select role",
    characterSelectPersonal: "Personal Duel · Select role",
    characterSelectDuel: "1v1 Duel · Select role",
    unlockHint: "Unlocked roles can play; unlock more every 10 games or rank up.",
    round4Awakening: "Round 4 · Awakening",
    botActing: "Action phase — Bots acting…",
    awakeningTitle: "Round 3 awakening",
    awakeningDesc: "Skill level cap +10, max HP +5, shield +5 for all.",
    start: "Start",
    gameOverTeamWin: "Game over. Your team wins!",
    gameOverTeamLose: "Game over. Enemy team wins!",
    gameOverPersonalWin: "Game over. You win!",
    gameOverPersonalLose: "Game over. You lose.",
    takeHit: "Take damage",
    defenseHint: "Use a defense card/skill to block, or click to take the hit (no cards/skills used).",
    usedDefenseCard: "blocked",
    blocked: "with",
    attack: "",
    backShort: "Back",
    deadNoHand: "You are dead. Cannot use hand cards.",
    deadNoHandOrSkill: "You are dead. Cannot use hand cards or skills.",
    youAreUnderAttack: "You are under attack",
    usedOnYou: "used on you",
    unknown: "Unknown",
    restartConfirm: "Restart the game?",
    restartDesc: "Current game will end and return to mode selection.",
    restartBtn: "Restart",
    cancel: "Cancel",
    settlementTitle: "Round summary",
    kills: "Kills",
    damageDealt: "Damage dealt",
    damageReceived: "Damage received",
    rank: "Rank",
    xpThisGame: "XP this game",
    gameEnded: "Game ended",
    settlement: "Settlement",
    enterActionPhase: "Enter action phase",
    exitGame: "Exit game",
    skillUpgradePhase: "Skill upgrade · Points left: ",
    languageOptionZh: "中文",
    languageOptionEn: "English",
    upgradeLabel: "+1 upgrade",
    confirmEnterActionPhase: "Confirm and enter action phase",
    skillUpgradeWaitForOthers: "Waiting for others to move...",
    teamDuelShort: "· Team duel",
    turnLabel: "Round",
    phaseLabel: "Phase",
    coreName: "Energy Core",
    shieldShort: " · Shield",
    handCards: "Hand",
    handCardsLocked: " (unavailable during skill upgrade)",
    handEmpty: "Hand empty",
    endTurn: "End turn",
    roleSkills: "Role skills",
    skillTargetHint: "Click skill then select target",
    battleLog: "Battle log",
    noLog: "No entries",
    speedUpHint: "Press Space to speed up bot actions",
    speedUpOn: "Speed up",
    speedUpOff: "Normal",
    redeemCodeTitle: "Redeem code",
    redeemCodePlaceholder: "Enter code",
    redeemCodeButton: "Redeem",
    redeemCodeSuccess: "Redeemed! Unlocked role 「Divine General」.",
    redeemCodeInvalid: "Invalid code.",
    hideDivineGeneral: "Hide",
    hideDivineGeneralHint: "Hidden role will not show until you enter the redeem code again",
    usernameLabel: "Username",
    usernamePlaceholder: "Display name in game",
    statusEscaped: "Escaped",
    loadingPreparing: "Preparing battle…",
    loadingFactChars: "Star Arena has {count} different characters.",
    loadingFactCards: "There are {count} different cards to discover.",
    loadingFactRound4: "After round 3, team mode unlocks stronger offensive cards.",
    loadingFactNecro: "Necromancers can use Raise Ally even when dead.",
    loadingFactEscape: "Each round, at most one bot may attempt to escape the match.",
  },
};

export function t(key: string, lang: Lang): string {
  return ui[lang][key] ?? ui.en[key] ?? key;
}

const roleNameZh: Record<string, string> = {
  role_flame_assassin: "烈焰刺客",
  role_iron_guardian: "铁壁守卫",
  role_shadow_mage: "暗影法师",
  role_light_priest: "光明祭司",
  role_storm_archer: "风暴箭手",
  role_frost_witch: "冰霜女巫",
  role_earth_warden: "大地守护者",
  role_blood_berserker: "嗜血狂战",
  role_time_trickster: "时空戏法",
  role_poison_alchemist: "剧毒炼金",
  role_wind_dancer: "风舞者",
  role_thunder_monk: "雷霆武僧",
  role_necromancer: "死灵术士",
  role_beast_tamer: "驯兽师",
  role_illusionist: "幻术师",
  role_blade_dancer: "刃舞者",
  role_runesmith: "符文铁匠",
  role_sun_paladin: "圣阳骑士",
  role_void_hunter: "虚空猎手",
  role_plague_doctor: "瘟疫医师",
  role_divine_general: "神将",
};

const skillNameZh: Record<string, string> = {
  skill_flame_strike: "烈焰打击",
  skill_burning_trail: "燃烧之径",
  skill_smoke_escape: "烟幕逃脱",
  skill_iron_skin: "铁皮",
  skill_shield_bash: "盾击",
  skill_guardian_roar: "守护怒吼",
  skill_last_stand: "背水一战",
  skill_shadow_bolt: "暗影箭",
  skill_silence: "沉默",
  skill_dark_barrier: "暗影屏障",
  skill_curse_of_weakness: "虚弱诅咒",
  skill_holy_light: "圣光",
  skill_blessing: "祝福",
  skill_divine_shield: "神圣护盾",
  skill_storm_shot: "风暴射击",
  skill_lightning_arrow: "闪电箭",
  skill_wind_wall: "风墙",
  skill_frost_bolt: "冰霜箭",
  skill_ice_barrier: "冰障",
  skill_blizzard: "暴风雪",
  skill_earth_spike: "地刺",
  skill_stone_skin: "石肤",
  skill_earthquake: "地震",
  skill_blood_rage: "嗜血",
  skill_blood_siphon: "吸血",
  skill_berserk: "狂暴",
  skill_time_freeze: "时间凝滞",
  skill_haste: "加速",
  skill_rewind: "回溯",
  skill_poison_vial: "毒瓶",
  skill_toxic_cloud: "毒云",
  skill_antidote: "解毒",
  skill_wind_slash: "风斩",
  skill_dodge: "闪避",
  skill_cyclone: "旋风",
  skill_thunder_palm: "雷掌",
  skill_chi_blast: "气劲",
  skill_meditate: "冥想",
  skill_soul_drain: "灵魂汲取",
  skill_raise_ally: "复活盟友",
  skill_death_mark: "死亡标记",
  skill_wolf_bite: "狼咬",
  skill_bear_guard: "熊护",
  skill_eagle_scout: "鹰眼",
  skill_mirror_image: "镜像",
  skill_confuse: "迷惑",
  skill_phantom_strike: "幻影打击",
  skill_blade_flurry: "刃舞",
  skill_evasion: "闪避",
  skill_blood_dance: "血舞",
  skill_rune_shield: "符文护盾",
  skill_rune_blast: "符文冲击",
  skill_empower: "强化",
  skill_holy_strike: "神圣打击",
  skill_aura_of_light: "光明光环",
  skill_judgment: "审判",
  skill_void_slash: "虚空斩",
  skill_phase_shift: "相位",
  skill_void_mark: "虚空印记",
  skill_plague_strike: "瘟疫打击",
  skill_heal: "治疗",
  skill_epidemic: "传染",
  skill_divine_strike_5: "神罚（5穿）",
  skill_divine_strike_10: "神罚（10穿）",
  skill_divine_restore: "神佑（5血5盾）",
};

export function getRoleName(roleId: string, lang: Lang): string {
  if (lang === "zh") return roleNameZh[roleId] ?? roleId;
  const r = ROLE_TEMPLATES.find((x) => x.id === roleId);
  return r ? r.name : roleId;
}

export function getSkillName(skillId: string, lang: Lang): string {
  if (lang === "zh") return skillNameZh[skillId] ?? skillId;
  for (const role of ROLE_TEMPLATES) {
    const s = role.skills.find((x) => x.id === skillId);
    if (s) return s.name;
  }
  return skillId;
}

export function getSkillDescription(skillId: string, lang: Lang): string {
  for (const role of ROLE_TEMPLATES) {
    const s = role.skills.find((x) => x.id === skillId);
    if (s) return s.description;
  }
  return "";
}

const cardNameZh: Record<string, string> = {
  card_fire_bolt_1: "火焰箭 I",
  card_fire_bolt_2: "火焰箭 II",
  card_fire_bolt_3: "火焰箭 III",
  card_shadow_dart_1: "暗影镖 I",
  card_shadow_dart_2: "暗影镖 II",
  card_shadow_dart_3: "暗影镖 III",
  card_light_spear_1: "光矛 I",
  card_light_spear_2: "光矛 II",
  card_light_spear_3: "光矛 III",
  card_finishing_blow: "终结一击",
  card_flame_wave_1: "火焰波 I",
  card_flame_wave_2: "火焰波 II",
  card_thunder_chain_1: "雷链 I",
  card_thunder_chain_2: "雷链 II",
  card_quake_1: "地震 I",
  card_quake_2: "地震 II",
  card_arrow_rain_1: "箭雨 I",
  card_arrow_rain_2: "箭雨 II",
  card_plague_spray: "瘟疫喷洒",
  card_meteor_shower: "流星雨",
  card_heal_1: "治疗 I",
  card_heal_2: "治疗 II",
  card_shield_1: "护盾 I",
  card_shield_2: "护盾 II",
  card_defense: "防御",
  card_counter: "反击",
};

export function getCardName(cardId: string, lang: Lang): string {
  const c = CARD_TEMPLATES.find((x) => x.id === cardId);
  const enName = c ? c.name : cardId;
  if (lang === "zh") return cardNameZh[cardId] ?? enName;
  return enName;
}

export function getCardDescription(cardId: string, lang: Lang): string {
  const c = CARD_TEMPLATES.find((x) => x.id === cardId);
  return c ? c.description : "";
}

const HELP_RULES_ZH = `游戏规则

回合流程
1. 补牌阶段：按玩家号 1→8 依次抽牌，手牌数补至等于最大血量。
2. 技能升级阶段（30 秒）：根据上回合造成的伤害获得技能点，可给任意技能升级；超时未用的点数将随机分配。
3. 行动阶段（20 秒）：可打出手牌、使用 CD 为 0 的技能；可指定目标（单体伤害需选敌方）。

个人对决：4 人混战，最后存活者胜。
团队对决：4v4，P1–P4 为 A 队、P5–P8 为 B 队；仅可对敌方造成伤害，可为队友治疗/护盾。一方全灭即败。

阵亡：血量≤0 后不可再使用手牌与技能，不可被选为伤害目标（复活类除外）。
手牌：从中央牌堆抽取，仅自己可见；使用后进入弃牌堆。牌堆不足时系统会随机生成新牌。`;

const HELP_RULES_EN = `Rules

Turn flow
1. Draw: Players 1→8 draw until hand size = max HP.
2. Skill upgrade (30s): Gain points from damage; upgrade skills; unused points are random.
3. Action (20s): Play cards, use skills (CD 0); choose targets for single-target damage.

Personal: 4-player battle, last standing wins.
Team: 4v4, P1–P4 vs P5–P8; damage enemies only; heal/shield allies. Wipe the enemy team to win.

Death: No hand/skills, not targetable (except revive).
Cards: Drawn from the deck; after use, discarded. Deck refills when empty.`;

export function getHelpRules(lang: Lang): string {
  return lang === "zh" ? HELP_RULES_ZH : HELP_RULES_EN;
}

const RANK_TIER_NAME_ZH: Record<string, string> = {
  "Black Dirt": "黑土",
  "Plank Wood": "木板",
  "Hard Stone": "硬石",
  "Melted Iron": "熔铁",
  "Undefeatable Diamond": "不摧钻石",
  "Legendary Bedrock": "传说基岩",
  "Godly StarStone": "神性星石",
};

export function getTierNameTranslated(enName: string, lang: Lang): string {
  return lang === "zh" ? (RANK_TIER_NAME_ZH[enName] ?? enName) : enName;
}
