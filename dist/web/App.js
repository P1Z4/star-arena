import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useMemo, useState, useCallback, useRef } from "react";
import { createGame, startTurnForHumanControl, playCardForPlayer, useSkillForPlayer, allocateSkillPoint, advanceToActionPhase, getBotActionsForTurn, getValidDamageTargets, applySingleBotCard, applySingleBotSkill, tryBotDefend, finishBotPhaseAndEndTurn, getCardEffectSummary, getSkillEffectSummary, isCardDefensive, isSkillDefensive, isOffensiveCard, isGameOver, computeWinners, } from "../engine/game";
import { CARD_TEMPLATES } from "../data/cards";
import { ROLE_TEMPLATES } from "../data/characters";
import { EffectOverlay } from "./EffectOverlay";
import { getUserState, setUserState, onGameEnd, isRoleUnlocked, getFreeUnlockTokens, unlockRoleWithGames, getRankInfo, } from "./userState";
const HUMAN_PLAYER_ID = "P1";
let effectIdCounter = 1;
function cloneState(state) {
    return structuredClone(state);
}
/** Shuffle array in-place (Fisher-Yates). */
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
function getPlayer(state, playerId) {
    return state.players.find((p) => p.playerId === playerId);
}
function cardTitle(card, state) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    const base = tmpl ? tmpl.name : card.templateId;
    const isPlus = state?.gameMode === "team" &&
        state?.currentTurn != null &&
        state.currentTurn > 3 &&
        !isOffensiveCard(card.templateId);
    return isPlus ? `${base}+` : base;
}
function cardDescription(card) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    return tmpl ? tmpl.description : "";
}
function roleName(player) {
    const tmpl = ROLE_TEMPLATES.find((r) => r.id === player.role.templateId);
    return tmpl ? tmpl.name : player.role.templateId;
}
function getSkillTemplateById(skillTemplateId) {
    for (const role of ROLE_TEMPLATES) {
        const skill = role.skills.find((s) => s.id === skillTemplateId);
        if (skill)
            return skill;
    }
    return undefined;
}
function cardNeedsTarget(card) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    if (!tmpl)
        return false;
    return (tmpl.effectScriptId === "card_damage_single" ||
        tmpl.effectScriptId === "card_piercing_damage_single" ||
        tmpl.effectScriptId === "card_damage_and_heal_self");
}
function isDamageCard(cardTemplateId) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
    if (!tmpl)
        return false;
    return (tmpl.effectScriptId === "card_damage_single" ||
        tmpl.effectScriptId === "card_piercing_damage_single" ||
        tmpl.effectScriptId === "card_damage_and_heal_self" ||
        tmpl.effectScriptId === "card_damage_all" ||
        tmpl.effectScriptId === "card_execute_style");
}
function isDamageSkill(skillTemplateId) {
    const tmpl = getSkillTemplateById(skillTemplateId);
    if (!tmpl)
        return false;
    return (tmpl.effectScriptId === "skill_damage_single" ||
        tmpl.effectScriptId === "skill_damage_all" ||
        tmpl.effectScriptId === "skill_damage_and_heal_self");
}
function inferEffectKindFromCard(card) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    if (!tmpl)
        return "damage";
    if (tmpl.tags.includes("fire"))
        return "fire";
    if (tmpl.tags.includes("shadow") || tmpl.tags.includes("dark"))
        return "dark";
    if (tmpl.tags.includes("light") || tmpl.tags.includes("piercing"))
        return "light";
    if (tmpl.tags.includes("lightning"))
        return "lightning";
    if (tmpl.tags.includes("poison") || tmpl.tags.includes("dot"))
        return "poison";
    if (tmpl.effectScriptId === "card_piercing_damage_single")
        return "pierce";
    if (tmpl.category === "SelfDefence")
        return "shield";
    if (tmpl.category === "Buff")
        return "buff";
    if (tmpl.category === "Control")
        return "control";
    if (tmpl.effectScriptId === "card_heal_self" || tmpl.tags.includes("heal"))
        return "heal";
    return "damage";
}
function inferEffectKindFromSkill(skill) {
    const tmpl = getSkillTemplateById(skill.templateId);
    if (!tmpl)
        return "damage";
    if (tmpl.category === "SelfDefence")
        return "shield";
    if (tmpl.category === "Buff")
        return "buff";
    if (tmpl.category === "Control")
        return "control";
    const n = tmpl.name.toLowerCase();
    if (n.includes("flame") || n.includes("fire") || n.includes("burn"))
        return "fire";
    if (n.includes("ice") || n.includes("frost"))
        return "ice";
    if (n.includes("shadow") || n.includes("dark") || n.includes("curse"))
        return "dark";
    if (n.includes("light") || n.includes("holy") || n.includes("divine"))
        return "light";
    if (n.includes("lightning") || n.includes("thunder"))
        return "lightning";
    if (n.includes("poison"))
        return "poison";
    if (tmpl.category === "Damage" || tmpl.category === "Mixed")
        return "damage";
    return "damage";
}
function skillDescription(skillTemplateId) {
    const tmpl = getSkillTemplateById(skillTemplateId);
    return tmpl?.description ?? "";
}
const HELP_RULES = `游戏规则

回合流程
1. 补牌阶段：按玩家号 1→8 依次抽牌，手牌数补至等于最大血量。
2. 技能升级阶段（30 秒）：根据上回合造成的伤害获得技能点，可给任意技能升级；超时未用的点数将随机分配。
3. 行动阶段（20 秒）：可打出手牌、使用 CD 为 0 的技能；可指定目标（单体伤害需选敌方）。

个人对决：4 人混战，最后存活者胜。
团队对决：4v4，P1–P4 为 A 队、P5–P8 为 B 队；仅可对敌方造成伤害，可为队友治疗/护盾。一方全灭即败。

阵亡：血量≤0 后不可再使用手牌与技能，不可被选为伤害目标（复活类除外）。
手牌：从中央牌堆抽取，仅自己可见；使用后进入弃牌堆。牌堆不足时系统会随机生成新牌。`;
function HelpPanel({ onClose }) {
    return (_jsxs("div", { style: {
            position: "fixed",
            top: 0,
            right: 0,
            width: "min(420px, 100vw)",
            height: "100vh",
            background: "#0f172a",
            borderLeft: "2px solid #334155",
            boxShadow: "-8px 0 24px rgba(0,0,0,0.5)",
            zIndex: 2000,
            overflow: "auto",
            padding: "20px",
            fontFamily: "system-ui, sans-serif",
            color: "#e5e7eb",
            fontSize: "13px",
        }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }, children: [_jsx("h3", { style: { margin: 0, fontSize: "18px" }, children: "\u89C4\u5219\u4E0E\u624B\u724C\u8BF4\u660E" }), _jsx("button", { onClick: onClose, style: {
                            padding: "6px 12px",
                            borderRadius: "6px",
                            border: "1px solid #475569",
                            background: "#1e293b",
                            color: "#e5e7eb",
                            cursor: "pointer",
                        }, children: "\u5173\u95ED" })] }), _jsx("div", { style: { whiteSpace: "pre-wrap", marginBottom: "24px", lineHeight: 1.6 }, children: HELP_RULES }), _jsx("h4", { style: { marginBottom: "8px", fontSize: "14px" }, children: "\u5168\u90E8\u624B\u724C\uFF08\u540D\u79F0 \u00B7 \u6548\u679C\uFF09" }), _jsx("div", { style: { display: "flex", flexDirection: "column", gap: "8px" }, children: CARD_TEMPLATES.map((c) => (_jsxs("div", { style: {
                        padding: "10px",
                        background: "#1e293b",
                        borderRadius: "8px",
                        borderLeft: "3px solid #475569",
                    }, children: [_jsx("div", { style: { fontWeight: 600, marginBottom: "4px" }, children: c.name }), _jsx("div", { style: { fontSize: "12px", color: "#94a3b8" }, children: c.description })] }, c.id))) })] }));
}
function CharacterDetailPanel({ role, unlocked, freeUnlockTokens, onLock, onUnlockWithGames, onBack, }) {
    const [imgError, setImgError] = useState(false);
    const portraitSrc = `/role-portraits/${role.id}.png`;
    // DEBUG: log attempted URL when component mounts
    React.useEffect(() => {
        const fullUrl = `${window.location.origin}${portraitSrc}`;
        console.log(`[Portrait DEBUG] Role: ${role.name} (${role.id})`);
        console.log(`[Portrait DEBUG] Relative path: ${portraitSrc}`);
        console.log(`[Portrait DEBUG] Full URL: ${fullUrl}`);
    }, [role.id, role.name, portraitSrc]);
    return (_jsxs("div", { style: {
            marginTop: "16px",
            padding: "20px",
            background: "#1e293b",
            borderRadius: "12px",
            border: "2px solid #475569",
        }, children: [_jsxs("div", { style: { display: "flex", gap: "20px", marginBottom: "16px", flexWrap: "wrap" }, children: [_jsx("div", { style: {
                            width: "120px",
                            height: "120px",
                            borderRadius: "12px",
                            overflow: "hidden",
                            background: "#0f172a",
                            flexShrink: 0,
                        }, children: !imgError ? (_jsx("img", { src: portraitSrc, alt: role.name, style: { width: "100%", height: "100%", objectFit: "cover" }, onLoad: () => console.log(`[Portrait DEBUG] ✓ Loaded: ${portraitSrc}`), onError: (e) => {
                                setImgError(true);
                                console.warn(`[Portrait DEBUG] ✗ Failed to load: ${portraitSrc}`);
                                console.warn(`[Portrait DEBUG] Full URL was: ${window.location.origin}${portraitSrc}`);
                                console.warn(`[Portrait DEBUG] Check: file must be in public/role-portraits/${role.id}.png`);
                            } })) : (_jsxs("div", { style: {
                                width: "100%",
                                height: "100%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "linear-gradient(160deg, #475569 0%, #1e293b 50%, #0f172a 100%)",
                                color: "#94a3b8",
                            }, title: `Failed to load: ${portraitSrc} — Expected: public/role-portraits/${role.id}.png`, children: [_jsxs("svg", { width: "100%", height: "100%", viewBox: "0 0 100 100", style: { display: "block", flex: 1 }, preserveAspectRatio: "xMidYMid meet", children: [_jsx("defs", { children: _jsxs("linearGradient", { id: "portraitBg", x1: "0%", y1: "0%", x2: "100%", y2: "100%", children: [_jsx("stop", { offset: "0%", stopColor: "#64748b" }), _jsx("stop", { offset: "100%", stopColor: "#334155" })] }) }), _jsx("circle", { cx: "50", cy: "50", r: "48", fill: "url(#portraitBg)", stroke: "#475569", strokeWidth: "2" }), _jsx("text", { x: "50", y: "58", textAnchor: "middle", fill: "#e2e8f0", fontSize: "36", fontWeight: "700", fontFamily: "system-ui, sans-serif", children: role.name.charAt(0) })] }), _jsxs("div", { style: { fontSize: "9px", padding: "4px", textAlign: "center", color: "#94a3b8", wordBreak: "break-all" }, children: ["DEBUG: ", portraitSrc] })] })) }), _jsxs("div", { style: { flex: 1, minWidth: "200px" }, children: [_jsx("h3", { style: { margin: "0 0 8px 0", fontSize: "20px" }, children: role.name }), _jsx("p", { style: { margin: 0, fontSize: "12px", color: "#94a3b8" }, children: role.description }), _jsxs("p", { style: { margin: "8px 0 0 0", fontSize: "13px" }, children: ["\u6700\u5927\u8840\u91CF\uFF1A", role.maxHp] })] })] }), _jsxs("div", { style: { marginBottom: "16px" }, children: [_jsx("h4", { style: { margin: "0 0 8px 0", fontSize: "14px" }, children: "\u6280\u80FD\uFF08CD \u4E0E\u6548\u679C\uFF09" }), role.skills.map((s) => (_jsxs("div", { style: {
                            padding: "10px",
                            background: "#0f172a",
                            borderRadius: "8px",
                            marginBottom: "8px",
                        }, children: [_jsx("div", { style: { fontWeight: 600 }, children: s.name }), _jsxs("div", { style: { fontSize: "12px", color: "#94a3b8", marginTop: "4px" }, children: ["CD\uFF1A", s.baseCooldown, " \u56DE\u5408 \u00B7 \u6700\u9AD8\u7B49\u7EA7 ", s.maxLevel] }), _jsx("div", { style: { fontSize: "12px", marginTop: "4px" }, children: s.description })] }, s.id)))] }), _jsxs("div", { style: { display: "flex", gap: "12px", flexWrap: "wrap" }, children: [_jsx("button", { onClick: onBack, style: {
                            padding: "10px 20px",
                            borderRadius: "8px",
                            border: "1px solid #475569",
                            background: "transparent",
                            color: "#e5e7eb",
                            cursor: "pointer",
                        }, children: "\u8FD4\u56DE\u5217\u8868" }), unlocked ? (_jsx("button", { onClick: onLock, style: {
                            padding: "12px 24px",
                            borderRadius: "8px",
                            border: "none",
                            background: "#dc2626",
                            color: "#fff",
                            fontWeight: 700,
                            cursor: "pointer",
                            fontSize: "14px",
                        }, children: "\u9501\u5B9A\u5E76\u8FDB\u5165\u6E38\u620F" })) : (_jsxs("button", { onClick: onUnlockWithGames, disabled: freeUnlockTokens <= 0, style: {
                            padding: "12px 24px",
                            borderRadius: "8px",
                            border: "2px solid #22c55e",
                            background: "transparent",
                            color: freeUnlockTokens > 0 ? "#22c55e" : "#64748b",
                            fontWeight: 700,
                            cursor: freeUnlockTokens > 0 ? "pointer" : "not-allowed",
                            fontSize: "14px",
                            opacity: freeUnlockTokens > 0 ? 1 : 0.6,
                        }, children: ["\u514D\u8D39\u89E3\u9501\uFF0810\u5C40/\u6BB5\u4F4D\u63D0\u5347\uFF09", freeUnlockTokens > 0 ? `(剩余${freeUnlockTokens}次)` : ""] }))] })] }));
}
export const App = () => {
    const [user, setUser] = useState(() => getUserState());
    const [screen, setScreen] = useState(user.isLoggedIn ? "start" : "login");
    const [gameMode, setGameMode] = useState(null);
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [previewRoleId, setPreviewRoleId] = useState(null);
    const [helpOpen, setHelpOpen] = useState(false);
    const [gameEndResult, setGameEndResult] = useState(null);
    const [showSettlementDetail, setShowSettlementDetail] = useState(false);
    const [showRestartConfirm, setShowRestartConfirm] = useState(false);
    const [state, setState] = useState(null);
    const human = useMemo(() => (state ? getPlayer(state, HUMAN_PLAYER_ID) : undefined), [state]);
    const validDamageTargetIds = useMemo(() => state
        ? new Set(getValidDamageTargets(state, HUMAN_PLAYER_ID).map((p) => p.playerId))
        : new Set(), [state]);
    const [log, setLog] = useState([]);
    const [pendingAction, setPendingAction] = useState(null);
    const [effects, setEffects] = useState([]);
    const [effectOverlay, setEffectOverlay] = useState(null);
    const [pendingBotAttack, setPendingBotAttack] = useState(null);
    const [botActionQueue, setBotActionQueue] = useState([]);
    const [showRound3AwakeningPrompt, setShowRound3AwakeningPrompt] = useState(false);
    const stateRef = useRef(state);
    stateRef.current = state;
    const appendLog = (msg) => {
        setLog((prev) => [...prev, msg].slice(-20));
    };
    const showEffectOverlay = useCallback((kind, sourceLabel, targetLabel, cardOrSkillName) => {
        setEffectOverlay({ kind, sourceLabel, targetLabel, cardOrSkillName });
    }, []);
    const handlePlayCardImmediate = (cardId, targetPlayerId) => {
        if (!state || !human)
            return;
        if (human.status !== "Alive")
            return;
        if (isGameOver(state))
            return;
        const card = human.handCards.find((c) => c.instanceId === cardId);
        const next = cloneState(state);
        const ok = playCardForPlayer(next, HUMAN_PLAYER_ID, cardId, targetPlayerId);
        if (ok && card) {
            const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
            const title = tmpl?.name ?? "Card";
            appendLog(`You played ${title}.`);
            const kind = inferEffectKindFromCard(card);
            const targetP = targetPlayerId ? next.players.find((p) => p.playerId === targetPlayerId) : null;
            showEffectOverlay(kind, HUMAN_PLAYER_ID, targetP?.playerId ?? null, title);
            setState(next);
        }
    };
    const handlePlayCard = (card) => {
        if (cardNeedsTarget(card)) {
            setPendingAction({ type: "card", cardId: card.instanceId });
        }
        else {
            handlePlayCardImmediate(card.instanceId);
        }
    };
    const handleUseSkillImmediate = (skillTemplateId, targetPlayerId) => {
        if (!state || !human)
            return;
        if (human.status !== "Alive")
            return;
        if (isGameOver(state))
            return;
        const next = cloneState(state);
        const ok = useSkillForPlayer(next, HUMAN_PLAYER_ID, skillTemplateId, targetPlayerId);
        if (ok) {
            const tmpl = getSkillTemplateById(skillTemplateId);
            const title = tmpl?.name ?? "Skill";
            appendLog(`You used ${title}.`);
            const skillInst = getPlayer(next, HUMAN_PLAYER_ID)?.role.skills.find((s) => s.templateId === skillTemplateId);
            const kind = skillInst
                ? inferEffectKindFromSkill(skillInst)
                : "damage";
            const targetP = targetPlayerId ? next.players.find((p) => p.playerId === targetPlayerId) : null;
            showEffectOverlay(kind, HUMAN_PLAYER_ID, targetP?.playerId ?? null, title);
            setState(next);
        }
    };
    const handleUseSkill = (skill) => {
        const tmpl = getSkillTemplateById(skill.templateId);
        if (!tmpl)
            return;
        const needsTarget = tmpl.targetType === "SingleOther" || tmpl.targetType === "MultipleOthers";
        if (needsTarget) {
            setPendingAction({ type: "skill", skillTemplateId: skill.templateId });
        }
        else {
            handleUseSkillImmediate(skill.templateId);
        }
    };
    const processNextBotAction = useCallback((initialQueue) => {
        const currentState = stateRef.current;
        if (!currentState)
            return;
        const queue = initialQueue ?? botActionQueue;
        if (queue.length === 0) {
            // 超过3回合后先全屏提示「第3回合觉醒角色」，再进入第4回合
            if (currentState.currentTurn === 3) {
                setShowRound3AwakeningPrompt(true);
                setBotActionQueue([]);
                return;
            }
            const next = cloneState(currentState);
            finishBotPhaseAndEndTurn(next);
            if (!isGameOver(next)) {
                startTurnForHumanControl(next, HUMAN_PLAYER_ID);
                appendLog(`New turn started.`);
            }
            else {
                const winners = computeWinners(next);
                const humanWon = winners.includes(HUMAN_PLAYER_ID);
                const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
                const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
                const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
                const oldRank = getRankInfo(next.gameMode);
                const oldRankStr = oldRank.isGodly ? `${oldRank.tierName} 胜场${oldRank.godlyWins}` : `${oldRank.tierName} Lv.${oldRank.level}`;
                onGameEnd({
                    gameMode: next.gameMode,
                    humanWon,
                    humanDiedFirst,
                    humanKills,
                });
                setUser(getUserState());
                const newRank = getRankInfo(next.gameMode);
                const newRankStr = newRank.isGodly ? `${newRank.tierName} 胜场${newRank.godlyWins}` : `${newRank.tierName} Lv.${newRank.level}`;
                const xpChange = humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10);
                setGameEndResult({
                    xpChange,
                    damageDealt: humanPlayer?.totalDamageDealt ?? 0,
                    damageReceived: humanPlayer?.totalDamageReceived ?? 0,
                    kills: humanPlayer?.kills ?? 0,
                    oldRankStr,
                    newRankStr,
                });
                appendLog(next.gameMode === "team"
                    ? humanWon
                        ? "Game over. Your team wins!"
                        : "Game over. Enemy team wins!"
                    : humanWon
                        ? "Game over. You win!"
                        : "Game over. You lose.");
            }
            setState(next);
            setBotActionQueue([]);
            return;
        }
        const [action, ...rest] = queue;
        setBotActionQueue(rest);
        const targetIsHuman = action.targetPlayerId === HUMAN_PLAYER_ID;
        if (targetIsHuman && action.targetPlayerId) {
            setBotActionQueue(rest);
            if (action.type === "card") {
                const bot = currentState.players.find((p) => p.playerId === action.botId);
                const cardInst = bot?.handCards.find((c) => c.instanceId === action.cardInstanceId);
                const cardTmpl = cardInst ? CARD_TEMPLATES.find((c) => c.id === cardInst.templateId) : null;
                setPendingBotAttack({
                    botId: action.botId,
                    targetPlayerId: action.targetPlayerId,
                    effectSummary: getCardEffectSummary(cardTmpl?.id ?? ""),
                    card: {
                        cardInstanceId: action.cardInstanceId,
                        cardName: cardTmpl?.name ?? "Unknown",
                    },
                });
            }
            else {
                const skillName = getSkillTemplateById(action.skillTemplateId)?.name ?? "Unknown";
                setPendingBotAttack({
                    botId: action.botId,
                    targetPlayerId: action.targetPlayerId,
                    effectSummary: getSkillEffectSummary(action.skillTemplateId),
                    skill: { skillTemplateId: action.skillTemplateId, skillName },
                });
            }
            return;
        }
        const actingBot = currentState.players.find((p) => p.playerId === action.botId);
        if (!actingBot || actingBot.status !== "Alive") {
            const aliveIds = new Set(currentState.players.filter((p) => p.status === "Alive").map((p) => p.playerId));
            const filteredRest = rest.filter((a) => aliveIds.has(a.botId));
            setBotActionQueue(filteredRest);
            setTimeout(() => processNextBotAction(filteredRest), 0);
            return;
        }
        const next = cloneState(currentState);
        const targetIsBot = action.targetPlayerId &&
            action.targetPlayerId !== HUMAN_PLAYER_ID;
        if (targetIsBot && action.targetPlayerId) {
            const defendResult = tryBotDefend(next, action.targetPlayerId);
            if (defendResult.defended) {
                if (defendResult.usedCardName) {
                    appendLog(`${action.targetPlayerId} used defensive card [${defendResult.usedCardName}].`);
                }
                if (defendResult.usedSkillName) {
                    appendLog(`${action.targetPlayerId} used defensive skill [${defendResult.usedSkillName}].`);
                }
            }
        }
        if (action.type === "card") {
            const bot = currentState.players.find((p) => p.playerId === action.botId);
            const cardInst = bot?.handCards.find((c) => c.instanceId === action.cardInstanceId);
            const cardTmpl = cardInst ? CARD_TEMPLATES.find((c) => c.id === cardInst.templateId) : null;
            const cardName = cardTmpl?.name ?? "Card";
            const summary = getCardEffectSummary(cardTmpl?.id ?? "");
            const targetLabel = action.targetPlayerId ?? "all";
            appendLog(`${action.botId} played [${cardName}] (${summary}) → target: ${targetLabel}`);
            const kind = cardInst ? inferEffectKindFromCard(cardInst) : "damage";
            showEffectOverlay(kind, action.botId, action.targetPlayerId, cardName);
            applySingleBotCard(next, action.botId, action.cardInstanceId, action.targetPlayerId);
        }
        else {
            const skillName = getSkillTemplateById(action.skillTemplateId)?.name ?? "Skill";
            const summary = getSkillEffectSummary(action.skillTemplateId);
            const targetLabel = action.targetPlayerId ?? "self";
            appendLog(`${action.botId} used [${skillName}] (${summary}) → target: ${targetLabel}`);
            showEffectOverlay("damage", action.botId, action.targetPlayerId, skillName);
            applySingleBotSkill(next, action.botId, action.skillTemplateId, action.targetPlayerId);
        }
        const aliveIds = new Set(next.players.filter((p) => p.status === "Alive").map((p) => p.playerId));
        const filteredRest = rest.filter((a) => aliveIds.has(a.botId));
        setState(next);
        setBotActionQueue(filteredRest);
        setTimeout(() => processNextBotAction(filteredRest), 600);
    }, [botActionQueue, showEffectOverlay, appendLog]);
    const handleSkipDefense = useCallback(() => {
        if (!pendingBotAttack || !state)
            return;
        const next = cloneState(state);
        const name = pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "Attack";
        if (pendingBotAttack.card) {
            applySingleBotCard(next, pendingBotAttack.botId, pendingBotAttack.card.cardInstanceId, pendingBotAttack.targetPlayerId);
        }
        else if (pendingBotAttack.skill) {
            applySingleBotSkill(next, pendingBotAttack.botId, pendingBotAttack.skill.skillTemplateId, pendingBotAttack.targetPlayerId);
        }
        appendLog(`${pendingBotAttack.botId} attacked you with [${name}] (${pendingBotAttack.effectSummary}) → you took the hit.`);
        showEffectOverlay("damage", pendingBotAttack.botId, HUMAN_PLAYER_ID, name);
        setState(next);
        setPendingBotAttack(null);
        setTimeout(() => processNextBotAction(), 600);
    }, [pendingBotAttack, state, processNextBotAction, showEffectOverlay]);
    const handleEndTurn = () => {
        if (!state || isGameOver(state))
            return;
        processNextBotAction(botActionQueue.length > 0 ? botActionQueue : undefined);
    };
    /** 确认「第3回合觉醒」提示后进入第4回合并应用觉醒加成 */
    const confirmRound3Awakening = () => {
        const current = stateRef.current;
        if (!current || current.currentTurn !== 3) {
            setShowRound3AwakeningPrompt(false);
            return;
        }
        const next = cloneState(current);
        finishBotPhaseAndEndTurn(next);
        if (!isGameOver(next)) {
            startTurnForHumanControl(next, HUMAN_PLAYER_ID);
            appendLog(`第4回合 · 觉醒开始`);
        }
        else {
            const winners = computeWinners(next);
            const humanWon = winners.includes(HUMAN_PLAYER_ID);
            const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
            const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
            const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
            const oldRank = getRankInfo(next.gameMode);
            const oldRankStr = oldRank.isGodly ? `${oldRank.tierName} 胜场${oldRank.godlyWins}` : `${oldRank.tierName} Lv.${oldRank.level}`;
            onGameEnd({
                gameMode: next.gameMode,
                humanWon,
                humanDiedFirst,
                humanKills,
            });
            setUser(getUserState());
            const newRank = getRankInfo(next.gameMode);
            const newRankStr = newRank.isGodly ? `${newRank.tierName} 胜场${newRank.godlyWins}` : `${newRank.tierName} Lv.${newRank.level}`;
            const xpChange = humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10);
            setGameEndResult({
                xpChange,
                damageDealt: humanPlayer?.totalDamageDealt ?? 0,
                damageReceived: humanPlayer?.totalDamageReceived ?? 0,
                kills: humanPlayer?.kills ?? 0,
                oldRankStr,
                newRankStr,
            });
            appendLog(next.gameMode === "team"
                ? humanWon ? "Game over. Your team wins!" : "Game over. Enemy team wins!"
                : humanWon ? "Game over. You win!" : "Game over. You lose.");
        }
        setState(next);
        setBotActionQueue([]);
        setShowRound3AwakeningPrompt(false);
    };
    const handleAllocateSkillPoint = (skillTemplateId) => {
        if (!state)
            return;
        const next = cloneState(state);
        const ok = allocateSkillPoint(next, HUMAN_PLAYER_ID, skillTemplateId);
        if (ok)
            setState(next);
    };
    const handleFinishSkillUpgrade = () => {
        if (!state)
            return;
        const next = cloneState(state);
        advanceToActionPhase(next);
        setState(next);
        const botActions = shuffle([...getBotActionsForTurn(next, HUMAN_PLAYER_ID)]);
        setBotActionQueue(botActions);
        appendLog("Action phase — everyone acts at the same time. Your turn.");
    };
    const startGame = useCallback((mode, roleId) => {
        const s = createGame({
            gameMode: mode,
            playerCount: mode === "personal" ? 4 : 8,
            humanRoleId: roleId,
        });
        startTurnForHumanControl(s, HUMAN_PLAYER_ID);
        setState(cloneState(s));
        setScreen("game");
        setLog([]);
        setPendingAction(null);
        setPendingBotAttack(null);
        setBotActionQueue([]);
        setEffectOverlay(null);
    }, []);
    const handleRestart = () => {
        setShowRestartConfirm(false);
        setGameEndResult(null);
        setShowSettlementDetail(false);
        setScreen("start");
        setGameMode(null);
        setSelectedRoleId(null);
        setPreviewRoleId(null);
        setState(null);
        setLog([]);
        setPendingAction(null);
        setEffects([]);
        setPendingBotAttack(null);
        setBotActionQueue([]);
        setEffectOverlay(null);
        setShowRound3AwakeningPrompt(false);
    };
    const handleExitWhileDead = () => {
        if (!state || !human || human.status === "Alive" || isGameOver(state))
            return;
        const humanDiedFirst = (state.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
        const xpChange = humanDiedFirst ? -20 : -10;
        const oldRank = getRankInfo(state.gameMode);
        const oldRankStr = oldRank.isGodly ? `${oldRank.tierName} 胜场${oldRank.godlyWins}` : `${oldRank.tierName} Lv.${oldRank.level}`;
        onGameEnd({
            gameMode: state.gameMode,
            humanWon: false,
            humanDiedFirst,
            humanKills: 0,
        });
        setUser(getUserState());
        const newRank = getRankInfo(state.gameMode);
        const newRankStr = newRank.isGodly ? `${newRank.tierName} 胜场${newRank.godlyWins}` : `${newRank.tierName} Lv.${newRank.level}`;
        setGameEndResult({
            xpChange,
            damageDealt: human.totalDamageDealt ?? 0,
            damageReceived: human.totalDamageReceived ?? 0,
            kills: human.kills ?? 0,
            oldRankStr,
            newRankStr,
        });
        setShowSettlementDetail(true);
    };
    const inDefensePhase = pendingBotAttack != null;
    const inSkillUpgradePhase = state?.currentPhase === "SkillUpgrade";
    const humanDefensiveCards = human?.handCards.filter((c) => isCardDefensive(c.templateId)) ?? [];
    const humanDefensiveSkills = human?.role.skills.filter((s) => isSkillDefensive(s.templateId)) ?? [];
    const helpButton = (_jsx("button", { onClick: () => setHelpOpen((v) => !v), style: {
            position: "fixed",
            top: "12px",
            right: "12px",
            width: "36px",
            height: "36px",
            borderRadius: "9999px",
            border: "2px solid #64748b",
            background: "#1e293b",
            color: "#e5e7eb",
            fontSize: "18px",
            cursor: "pointer",
            zIndex: 1001,
        }, children: "?" }));
    if (screen === "login") {
        return (_jsxs("div", { style: {
                fontFamily: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
                padding: "24px",
                background: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
                color: "#e5e7eb",
                minHeight: "100vh",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "24px",
            }, children: [_jsx("h1", { style: { fontSize: "28px", fontWeight: 800, color: "#f97316", marginBottom: "8px" }, children: "\u661F\u73AF\u7ADE\u6280\u573A" }), _jsx("p", { style: { fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }, children: "\u8BF7\u767B\u5F55\u540E\u5F00\u59CB\u6E38\u620F" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "12px", width: "260px" }, children: [_jsx("button", { onClick: () => { }, style: {
                                padding: "14px 20px",
                                borderRadius: "10px",
                                border: "2px solid #475569",
                                background: "#1e293b",
                                color: "#94a3b8",
                                fontSize: "15px",
                                cursor: "pointer",
                            }, children: "\uD83D\uDCF1 \u624B\u673A\u53F7\u767B\u5F55" }), _jsx("button", { onClick: () => { }, style: {
                                padding: "14px 20px",
                                borderRadius: "10px",
                                border: "2px solid #475569",
                                background: "#1e293b",
                                color: "#94a3b8",
                                fontSize: "15px",
                                cursor: "pointer",
                            }, children: "\u2709\uFE0F \u90AE\u7BB1\u767B\u5F55" }), _jsx("button", { onClick: () => { }, style: {
                                padding: "14px 20px",
                                borderRadius: "10px",
                                border: "2px solid #07c160",
                                background: "#1e293b",
                                color: "#e5e7eb",
                                fontSize: "15px",
                                cursor: "pointer",
                            }, children: "\u5FAE\u4FE1\u767B\u5F55" }), _jsx("button", { onClick: () => {
                                setUserState({ isLoggedIn: true });
                                setUser(getUserState());
                                setScreen("start");
                            }, style: {
                                padding: "14px 20px",
                                borderRadius: "10px",
                                border: "none",
                                background: "#f97316",
                                color: "#fff",
                                fontSize: "15px",
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: "\u5FEB\u901F\u4F53\u9A8C\uFF08\u6E38\u5BA2\uFF09" })] })] }));
    }
    if (screen === "start") {
        return (_jsxs("div", { style: {
                fontFamily: "system-ui, sans-serif",
                padding: "24px",
                background: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
                color: "#e5e7eb",
                minHeight: "100vh",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "24px",
            }, children: [helpButton, helpOpen && _jsx(HelpPanel, { onClose: () => setHelpOpen(false) }), _jsx("h1", { style: {
                        fontSize: "32px",
                        fontWeight: 800,
                        color: "#f97316",
                        textShadow: "0 0 24px rgba(249,115,22,0.5)",
                        marginBottom: "8px",
                    }, children: "\u661F\u73AF\u7ADE\u6280\u573A" }), _jsx("p", { style: { fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }, children: "\u9009\u62E9\u5BF9\u6218\u6A21\u5F0F\uFF0C\u7136\u540E\u6311\u9009\u4F60\u7684\u82F1\u96C4" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "16px", width: "280px" }, children: [_jsx("button", { onClick: () => {
                                setGameMode("personal");
                                setScreen("characterSelect");
                            }, style: {
                                padding: "16px 24px",
                                borderRadius: "12px",
                                border: "2px solid #38bdf8",
                                background: "#0f172a",
                                color: "#e5e7eb",
                                fontSize: "18px",
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: "\u4E2A\u4EBA\u5BF9\u51B3 (Personal Duel)" }), _jsx("button", { onClick: () => {
                                setGameMode("team");
                                setScreen("characterSelect");
                            }, style: {
                                padding: "16px 24px",
                                borderRadius: "12px",
                                border: "2px solid #22c55e",
                                background: "#0f172a",
                                color: "#e5e7eb",
                                fontSize: "18px",
                                fontWeight: 600,
                                cursor: "pointer",
                            }, children: "\u56E2\u961F\u5BF9\u51B3 (Team Duel)" })] }), _jsx("p", { style: { fontSize: "12px", color: "#64748b", marginTop: "16px" }, children: "\u4E2A\u4EBA\uFF1A4 \u4EBA\u6DF7\u6218\uFF0C\u6700\u540E\u5B58\u6D3B\u8005\u80DC\u3002\u56E2\u961F\uFF1A4v4\uFF0C\u6D88\u706D\u5BF9\u65B9\u5168\u961F\u5373\u80DC\u3002" })] }));
    }
    if (screen === "characterSelect" && gameMode) {
        const previewRole = previewRoleId
            ? ROLE_TEMPLATES.find((r) => r.id === previewRoleId)
            : null;
        const freeTokens = getFreeUnlockTokens();
        return (_jsxs("div", { style: {
                fontFamily: "system-ui, sans-serif",
                padding: "24px",
                background: "#0f172a",
                color: "#e5e7eb",
                minHeight: "100vh",
                boxSizing: "border-box",
            }, children: [helpButton, helpOpen && _jsx(HelpPanel, { onClose: () => setHelpOpen(false) }), _jsx("h2", { style: { fontSize: "22px", marginBottom: "8px" }, children: gameMode === "team" ? "团队对决 · 选择角色" : "个人对决 · 选择角色" }), _jsx("p", { style: { fontSize: "13px", color: "#94a3b8", marginBottom: "16px" }, children: "\u5DF2\u89E3\u9501\u89D2\u8272\u53EF\u8FDB\u5165\u6E38\u620F\uFF1B\u672A\u89E3\u9501\u53EF\u67E5\u770B\u6280\u80FD\uFF0C\u6BCF 10 \u5C40\u6216\u6BB5\u4F4D\u63D0\u5347\u53EF\u514D\u8D39\u89E3\u9501" }), _jsx("div", { style: {
                        display: "flex",
                        gap: "24px",
                        marginBottom: "24px",
                        flexWrap: "wrap",
                    }, children: gameMode === "team" ? (_jsxs("div", { style: {
                            padding: "12px 20px",
                            borderRadius: "10px",
                            background: "#1e293b",
                            border: "1px solid #334155",
                            flex: "1 1 200px",
                            minWidth: "180px",
                        }, children: [_jsx("div", { style: { fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }, children: "\u56E2\u961F\u6392\u884C" }), _jsxs("div", { style: { fontSize: "18px", fontWeight: 700, color: "#f97316" }, children: [getRankInfo("team").tierEmoji, " ", getRankInfo("team").tierName] }), _jsx("div", { style: { fontSize: "13px", color: "#e5e7eb" }, children: getRankInfo("team").isGodly
                                    ? `胜场 ${getRankInfo("team").godlyWins}`
                                    : `Lv.${getRankInfo("team").level} · ${getRankInfo("team").xpInLevel}/${getRankInfo("team").xpPerLevel} XP` })] })) : (_jsxs("div", { style: {
                            padding: "12px 20px",
                            borderRadius: "10px",
                            background: "#1e293b",
                            border: "1px solid #334155",
                            flex: "1 1 200px",
                            minWidth: "180px",
                        }, children: [_jsx("div", { style: { fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }, children: "\u4E2A\u4EBA\u6392\u884C" }), _jsxs("div", { style: { fontSize: "18px", fontWeight: 700, color: "#f97316" }, children: [getRankInfo("personal").tierEmoji, " ", getRankInfo("personal").tierName] }), _jsx("div", { style: { fontSize: "13px", color: "#e5e7eb" }, children: getRankInfo("personal").isGodly
                                    ? `胜场 ${getRankInfo("personal").godlyWins}`
                                    : `Lv.${getRankInfo("personal").level} · ${getRankInfo("personal").xpInLevel}/${getRankInfo("personal").xpPerLevel} XP` })] })) }), _jsx("div", { style: {
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                        gap: "12px",
                        marginBottom: "20px",
                    }, children: ROLE_TEMPLATES.map((role) => {
                        const unlocked = isRoleUnlocked(role.id);
                        return (_jsx("div", { style: { position: "relative" }, children: _jsxs("button", { onClick: () => {
                                    if (!unlocked) {
                                        setSelectedRoleId(role.id);
                                        setPreviewRoleId(role.id);
                                        return;
                                    }
                                    if (previewRoleId === role.id) {
                                        startGame(gameMode, role.id);
                                    }
                                    else {
                                        setSelectedRoleId(role.id);
                                        setPreviewRoleId(role.id);
                                    }
                                }, style: {
                                    padding: "12px",
                                    borderRadius: "8px",
                                    border: `2px solid ${selectedRoleId === role.id ? "#f97316" : unlocked ? "#334155" : "#475569"}`,
                                    background: selectedRoleId === role.id ? "#1e293b" : "#0f172a",
                                    color: unlocked ? "#e5e7eb" : "#64748b",
                                    textAlign: "left",
                                    cursor: "pointer",
                                    fontSize: "13px",
                                    width: "100%",
                                    opacity: unlocked ? 1 : 0.85,
                                }, children: [!unlocked && (_jsx("span", { style: { position: "absolute", top: "4px", right: "8px", fontSize: "14px" }, children: "\uD83D\uDD12" })), _jsx("div", { style: { fontWeight: 700 }, children: role.name }), _jsxs("div", { style: { fontSize: "11px", color: "#94a3b8" }, children: ["HP ", role.maxHp, " \u00B7 ", role.skills.length, " \u6280\u80FD"] })] }) }, role.id));
                    }) }), previewRole && (_jsx(CharacterDetailPanel, { role: previewRole, unlocked: isRoleUnlocked(previewRole.id), freeUnlockTokens: freeTokens, onLock: () => selectedRoleId && startGame(gameMode, selectedRoleId), onUnlockWithGames: () => {
                        if (!selectedRoleId)
                            return;
                        const ok = unlockRoleWithGames(selectedRoleId);
                        if (ok)
                            setUser(getUserState());
                    }, onBack: () => setPreviewRoleId(null) })), !previewRole && (_jsx("div", { style: { display: "flex", gap: "12px" }, children: _jsx("button", { onClick: () => {
                            setPreviewRoleId(null);
                            setSelectedRoleId(null);
                            setScreen("start");
                        }, style: {
                            padding: "10px 20px",
                            borderRadius: "8px",
                            border: "1px solid #475569",
                            background: "transparent",
                            color: "#e5e7eb",
                            cursor: "pointer",
                        }, children: "\u8FD4\u56DE" }) }))] }));
    }
    if (!state)
        return null;
    const theme = {
        bg: "#2c1810",
        bgLight: "#3d2914",
        surface: "#4a3728",
        surfaceCard: "#5c4033",
        border: "#8b6914",
        borderGold: "#b8860b",
        text: "#f5e6d3",
        textMuted: "#c4a574",
        accentRed: "#a52a2a",
        accentGreen: "#2d5a27",
        accentBlue: "#1e4d6b",
        hpBar: "#8b0000",
        shieldBar: "#1e4d6b",
    };
    return (_jsxs("div", { style: {
            fontFamily: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
            padding: 0,
            background: `linear-gradient(180deg, ${theme.bg} 0%, ${theme.bgLight} 30%, ${theme.surface} 100%)`,
            color: theme.text,
            minHeight: "100vh",
            boxSizing: "border-box",
        }, children: [helpButton, helpOpen && _jsx(HelpPanel, { onClose: () => setHelpOpen(false) }), effectOverlay && (_jsx(EffectOverlay, { kind: effectOverlay.kind, sourceLabel: effectOverlay.sourceLabel, targetLabel: effectOverlay.targetLabel, cardOrSkillName: effectOverlay.cardOrSkillName, onComplete: () => setEffectOverlay(null) })), showRound3AwakeningPrompt && (_jsx("div", { style: {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1100,
                    background: "rgba(0,0,0,0.9)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                }, children: _jsxs("div", { style: {
                        textAlign: "center",
                        maxWidth: "360px",
                    }, children: [_jsx("div", { style: {
                                fontSize: "28px",
                                fontWeight: 700,
                                color: theme.borderGold,
                                marginBottom: "24px",
                                textShadow: "0 0 20px rgba(184,134,11,0.5)",
                            }, children: "\u7B2C3\u56DE\u5408\u89C9\u9192\u89D2\u8272" }), _jsx("p", { style: { fontSize: "16px", color: theme.textMuted, marginBottom: "32px", lineHeight: 1.5 }, children: "\u6280\u80FD\u7B49\u7EA7\u4E0A\u9650\u63D0\u5347\u81F310\uFF0C\u5168\u5458\u6700\u5927\u8840\u91CF+5\u3001\u62A4\u76FE+5" }), _jsx("button", { onClick: confirmRound3Awakening, style: {
                                padding: "14px 32px",
                                borderRadius: "12px",
                                border: "none",
                                background: theme.borderGold,
                                color: theme.bg,
                                fontWeight: 700,
                                fontSize: "18px",
                                cursor: "pointer",
                                boxShadow: "0 4px 16px rgba(184,134,11,0.4)",
                            }, children: "\u5F00\u59CB" })] }) })), showRestartConfirm && (_jsx("div", { style: {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1100,
                    background: "rgba(0,0,0,0.85)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                }, children: _jsxs("div", { style: {
                        background: theme.surface,
                        border: `2px solid ${theme.border}`,
                        borderRadius: "12px",
                        padding: "24px",
                        maxWidth: "320px",
                        textAlign: "center",
                    }, children: [_jsx("div", { style: { fontSize: "16px", fontWeight: 600, marginBottom: "16px", color: theme.text }, children: "\u786E\u5B9A\u8981\u91CD\u65B0\u5F00\u59CB\u5417\uFF1F" }), _jsx("div", { style: { fontSize: "13px", color: theme.textMuted, marginBottom: "20px" }, children: "\u5F53\u524D\u5BF9\u5C40\u5C06\u7ED3\u675F\uFF0C\u8FD4\u56DE\u6A21\u5F0F\u9009\u62E9\u754C\u9762\u3002" }), _jsxs("div", { style: { display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }, children: [_jsx("button", { onClick: () => setShowRestartConfirm(false), style: {
                                        padding: "10px 20px",
                                        borderRadius: "8px",
                                        border: `2px solid ${theme.border}`,
                                        background: "transparent",
                                        color: theme.text,
                                        cursor: "pointer",
                                        fontSize: "13px",
                                    }, children: "\u53D6\u6D88" }), _jsx("button", { onClick: handleRestart, style: {
                                        padding: "10px 20px",
                                        borderRadius: "8px",
                                        border: "none",
                                        background: theme.accentRed,
                                        color: theme.text,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        fontSize: "13px",
                                    }, children: "\u786E\u5B9A" })] })] }) })), gameEndResult && showSettlementDetail && (_jsx("div", { style: {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1100,
                    background: "rgba(0,0,0,0.9)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                }, children: _jsxs("div", { style: {
                        background: theme.surface,
                        border: `2px solid ${theme.borderGold}`,
                        borderRadius: "12px",
                        padding: "24px",
                        maxWidth: "360px",
                        textAlign: "center",
                    }, children: [_jsx("div", { style: { fontSize: "18px", fontWeight: 700, marginBottom: "20px", color: theme.borderGold }, children: "\u672C\u5C40\u7ED3\u7B97" }), _jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px", textAlign: "left" }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [_jsx("span", { style: { color: theme.textMuted }, children: "\u51FB\u6740\u6570" }), _jsx("span", { style: { fontWeight: 600, color: theme.text }, children: gameEndResult.kills })] }), _jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [_jsx("span", { style: { color: theme.textMuted }, children: "\u9020\u6210\u4F24\u5BB3" }), _jsx("span", { style: { fontWeight: 600, color: theme.accentRed }, children: gameEndResult.damageDealt })] }), _jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [_jsx("span", { style: { color: theme.textMuted }, children: "\u53D7\u5230\u4F24\u5BB3" }), _jsx("span", { style: { fontWeight: 600, color: theme.accentBlue }, children: gameEndResult.damageReceived })] }), _jsxs("div", { style: { borderTop: `1px solid ${theme.border}`, marginTop: "4px", paddingTop: "12px" }, children: [_jsx("div", { style: { fontSize: "12px", color: theme.textMuted, marginBottom: "4px" }, children: "\u6BB5\u4F4D" }), _jsxs("div", { style: { fontSize: "14px", color: theme.text }, children: [gameEndResult.oldRankStr, " \u2192 ", gameEndResult.newRankStr] })] }), _jsxs("div", { style: {
                                        fontSize: "16px",
                                        fontWeight: 700,
                                        color: gameEndResult.xpChange >= 0 ? theme.accentGreen : theme.accentRed,
                                    }, children: ["\u672C\u5C40\u7ECF\u9A8C ", gameEndResult.xpChange >= 0 ? "+" : "", gameEndResult.xpChange] })] }), _jsx("button", { onClick: () => { setShowSettlementDetail(false); handleRestart(); }, style: {
                                padding: "12px 24px",
                                borderRadius: "8px",
                                border: "none",
                                background: theme.borderGold,
                                color: theme.bg,
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: "14px",
                            }, children: "\u786E\u5B9A" })] }) })), gameEndResult && !showSettlementDetail && (_jsxs("div", { style: {
                    position: "fixed",
                    bottom: "24px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    zIndex: 1050,
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px 20px",
                    background: theme.surface,
                    border: `2px solid ${theme.borderGold}`,
                    borderRadius: "12px",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                }, children: [_jsx("span", { style: { fontSize: "14px", fontWeight: 600, color: theme.text }, children: "\u672C\u5C40\u5DF2\u7ED3\u675F" }), _jsx("button", { onClick: () => setShowSettlementDetail(true), style: {
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: "none",
                            background: theme.borderGold,
                            color: theme.bg,
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                        }, children: "\u7ED3\u7B97" }), _jsx("button", { onClick: () => setShowRestartConfirm(true), style: {
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: `2px solid ${theme.border}`,
                            background: "transparent",
                            color: theme.text,
                            cursor: "pointer",
                            fontSize: "13px",
                        }, children: "\u91CD\u65B0\u5F00\u59CB" })] })), inDefensePhase && pendingBotAttack && (_jsx("div", { style: {
                    position: "fixed",
                    inset: 0,
                    zIndex: 1000,
                    background: "rgba(0,0,0,0.85)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                }, children: _jsxs("div", { style: {
                        background: theme.surface,
                        border: `2px solid ${theme.borderGold}`,
                        borderRadius: "12px",
                        padding: "20px",
                        maxWidth: "400px",
                    }, children: [_jsx("div", { style: { fontSize: "18px", fontWeight: 700, marginBottom: "8px", color: theme.borderGold }, children: "\u4F60\u6B63\u5728\u88AB\u653B\u51FB" }), _jsxs("div", { style: { fontSize: "14px", color: theme.text, marginBottom: "12px" }, children: [pendingBotAttack.botId, " \u5BF9\u4F60\u4F7F\u7528\u4E86 [", pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "未知", "]\uFF1A", pendingBotAttack.effectSummary] }), _jsx("div", { style: { fontSize: "13px", color: theme.textMuted, marginBottom: "16px" }, children: "\u4F7F\u7528\u9632\u5FA1\u724C\u6216\u9632\u5FA1\u6280\u80FD\u683C\u6321\uFF0C\u6216\u70B9\u51FB\u300C\u627F\u53D7\u300D\u63A5\u53D7\u4F24\u5BB3\u3002" }), _jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }, children: [humanDefensiveCards.map((c) => (_jsx("button", { onClick: () => {
                                        if (!state || !human)
                                            return;
                                        const next = cloneState(state);
                                        const ok = playCardForPlayer(next, HUMAN_PLAYER_ID, c.instanceId);
                                        if (ok) {
                                            const tmpl = CARD_TEMPLATES.find((t) => t.id === c.templateId);
                                            const defenseName = tmpl?.name ?? "防御牌";
                                            const attacker = state.players.find((p) => p.playerId === pendingBotAttack.botId);
                                            const attackerRoleName = attacker ? roleName(attacker) : pendingBotAttack.botId;
                                            const attackName = pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "攻击";
                                            appendLog(`玩家${roleName(human)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`);
                                            showEffectOverlay(inferEffectKindFromCard(c), HUMAN_PLAYER_ID, null, tmpl?.name ?? "Defense");
                                            setState(next);
                                            setPendingBotAttack(null);
                                            setTimeout(() => processNextBotAction(), 600);
                                        }
                                    }, style: {
                                        padding: "6px 10px",
                                        borderRadius: "6px",
                                        border: `1px solid ${theme.accentBlue}`,
                                        background: theme.surfaceCard,
                                        color: theme.text,
                                        cursor: "pointer",
                                        fontSize: "12px",
                                    }, children: cardTitle(c, state) }, c.instanceId))), humanDefensiveSkills.map((s) => {
                                    const tmpl = getSkillTemplateById(s.templateId);
                                    if (!tmpl || s.currentCooldown > 0)
                                        return null;
                                    return (_jsx("button", { onClick: () => {
                                            if (!state || !human)
                                                return;
                                            const next = cloneState(state);
                                            const ok = useSkillForPlayer(next, HUMAN_PLAYER_ID, s.templateId);
                                            if (ok) {
                                                const defenseName = tmpl.name;
                                                const attacker = state.players.find((p) => p.playerId === pendingBotAttack.botId);
                                                const attackerRoleName = attacker ? roleName(attacker) : pendingBotAttack.botId;
                                                const attackName = pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "攻击";
                                                appendLog(`玩家${roleName(human)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`);
                                                showEffectOverlay(inferEffectKindFromSkill(s), HUMAN_PLAYER_ID, null, tmpl.name);
                                                setState(next);
                                                setPendingBotAttack(null);
                                                setTimeout(() => processNextBotAction(), 600);
                                            }
                                        }, style: {
                                            padding: "6px 10px",
                                            borderRadius: "6px",
                                            border: `1px solid ${theme.accentBlue}`,
                                            background: theme.surfaceCard,
                                            color: theme.text,
                                            cursor: "pointer",
                                            fontSize: "12px",
                                        }, children: tmpl.name }, s.templateId));
                                })] }), _jsx("button", { onClick: handleSkipDefense, style: {
                                padding: "10px 20px",
                                borderRadius: "8px",
                                border: "none",
                                background: theme.accentRed,
                                color: theme.text,
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: "14px",
                            }, children: "\u627F\u53D7\u4F24\u5BB3" })] }) })), inSkillUpgradePhase && human && human.status !== "Alive" && (_jsxs("div", { style: {
                    marginBottom: "16px",
                    padding: "12px",
                    background: theme.surface,
                    borderRadius: "8px",
                    border: `1px solid ${theme.border}`,
                }, children: [_jsx("div", { style: { fontSize: "14px", color: theme.textMuted, marginBottom: "8px" }, children: "\u5DF2\u9635\u4EA1\uFF0C\u65E0\u6CD5\u4F7F\u7528\u624B\u724C\u4E0E\u6280\u80FD\u3002" }), _jsxs("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" }, children: [_jsx("button", { onClick: handleFinishSkillUpgrade, style: {
                                    padding: "8px 16px",
                                    borderRadius: "8px",
                                    border: "none",
                                    background: theme.border,
                                    color: theme.text,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    fontSize: "13px",
                                }, children: "\u8FDB\u5165\u884C\u52A8\u9636\u6BB5" }), _jsx("button", { onClick: handleExitWhileDead, style: {
                                    padding: "8px 16px",
                                    borderRadius: "8px",
                                    border: `2px solid ${theme.accentRed}`,
                                    background: "transparent",
                                    color: theme.accentRed,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    fontSize: "13px",
                                }, children: "\u9000\u51FA\u6E38\u620F" })] })] })), inSkillUpgradePhase && human && human.status === "Alive" && (_jsxs("div", { style: {
                    marginBottom: "16px",
                    padding: "12px",
                    background: theme.surface,
                    borderRadius: "10px",
                    border: `2px solid ${theme.borderGold}`,
                }, children: [_jsxs("div", { style: { fontSize: "16px", fontWeight: 600, marginBottom: "8px", color: theme.borderGold }, children: ["\u6280\u80FD\u5347\u7EA7\u9636\u6BB5 \u00B7 \u5269\u4F59\u70B9\u6570\uFF1A", human.pendingSkillPoints ?? 0] }), _jsx("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }, children: human?.role.skills.map((s) => {
                            const tmpl = getSkillTemplateById(s.templateId);
                            if (!tmpl)
                                return null;
                            const skillMaxLevel = state.currentTurn > 3 ? 10 : 3;
                            const canUpgrade = (human?.pendingSkillPoints ?? 0) > 0 && s.currentLevel < skillMaxLevel;
                            return (_jsxs("button", { onClick: () => canUpgrade && handleAllocateSkillPoint(s.templateId), disabled: !canUpgrade, style: {
                                    padding: "8px 12px",
                                    borderRadius: "6px",
                                    border: `1px solid ${theme.border}`,
                                    background: canUpgrade ? theme.bgLight : theme.surfaceCard,
                                    color: theme.text,
                                    cursor: canUpgrade ? "pointer" : "not-allowed",
                                    fontSize: "12px",
                                    textAlign: "left",
                                    maxWidth: "200px",
                                }, children: [_jsxs("div", { style: { fontWeight: 600 }, children: [tmpl.name, " Lv.", s.currentLevel, "/", skillMaxLevel] }), _jsx("div", { style: { fontSize: "11px", color: theme.textMuted }, children: tmpl.description }), canUpgrade && _jsx("div", { style: { fontSize: "11px", color: theme.accentGreen }, children: "+1 \u5347\u7EA7" })] }, s.templateId));
                        }) }), _jsx("button", { onClick: handleFinishSkillUpgrade, style: {
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: "none",
                            background: theme.accentRed,
                            color: theme.text,
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: "13px",
                        }, children: "\u786E\u8BA4\u5E76\u8FDB\u5165\u884C\u52A8\u9636\u6BB5" })] })), _jsxs("div", { style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 16px",
                    background: theme.bg,
                    borderBottom: `2px solid ${theme.border}`,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                }, children: [_jsxs("span", { style: { fontSize: "18px", fontWeight: 700, color: theme.borderGold }, children: ["\u661F\u73AF\u7ADE\u6280\u573A", state.gameMode === "team" && (_jsx("span", { style: { fontSize: "13px", color: theme.accentGreen, marginLeft: "6px" }, children: "\u00B7 \u56E2\u961F\u5BF9\u51B3" }))] }), _jsxs("span", { style: { fontSize: "14px", color: theme.textMuted }, children: ["\u56DE\u5408 ", state.currentTurn, " \u00B7 \u9636\u6BB5 ", state.currentPhase === "Draw" ? "1" : state.currentPhase === "SkillUpgrade" ? "2" : "3"] })] }), _jsxs("div", { style: {
                    display: "grid",
                    gridTemplateColumns: "2fr 1fr",
                    gap: "16px",
                    padding: "16px",
                }, children: [_jsxs("div", { children: [_jsxs("div", { style: {
                                    position: "relative",
                                    marginBottom: "20px",
                                    width: "320px",
                                    height: "320px",
                                    marginLeft: "auto",
                                    marginRight: "auto",
                                    borderRadius: "9999px",
                                    background: `radial-gradient(ellipse 80% 80% at 50% 45%, ${theme.surfaceCard}, ${theme.surface} 50%, ${theme.bg} 100%)`,
                                    border: `3px solid ${theme.border}`,
                                    boxShadow: `inset 0 0 60px rgba(0,0,0,0.4), 0 0 20px rgba(139,105,20,0.2)`,
                                    overflow: "visible",
                                }, children: [_jsx("div", { style: {
                                            position: "absolute",
                                            top: "50%",
                                            left: "50%",
                                            transform: "translate(-50%, -50%)",
                                            fontSize: "13px",
                                            color: theme.textMuted,
                                            textAlign: "center",
                                            maxWidth: "55%",
                                        }, children: "\u6E90\u80FD\u4E4B\u6838" }), state.players.map((p, index) => {
                                        const total = state.players.length || 1;
                                        const angle = (2 * Math.PI * index) / total - Math.PI / 2;
                                        const radius = 148;
                                        const center = 160;
                                        const x = center + radius * Math.cos(angle);
                                        const y = center + radius * Math.sin(angle);
                                        const isHuman = p.playerId === HUMAN_PLAYER_ID;
                                        const effectForPlayer = effects.find((e) => e.playerId === p.playerId);
                                        const isDamageAction = pendingAction &&
                                            (pendingAction.type === "card"
                                                ? isDamageCard(human?.handCards.find((c) => c.instanceId === pendingAction.cardId)
                                                    ?.templateId ?? "")
                                                : isDamageSkill(pendingAction.skillTemplateId));
                                        const canTarget = p.status === "Alive" &&
                                            (!pendingAction ||
                                                !isDamageAction ||
                                                validDamageTargetIds.has(p.playerId));
                                        const hpPct = Math.max(0, (p.role.currentHp / p.role.maxHp) * 100);
                                        const shieldPct = Math.min(100, (p.role.shield / (p.role.maxHp + 2)) * 50);
                                        return (_jsx("div", { onClick: () => {
                                                if (!pendingAction || p.status !== "Alive")
                                                    return;
                                                if (isDamageAction && !validDamageTargetIds.has(p.playerId))
                                                    return;
                                                if (pendingAction.type === "card") {
                                                    handlePlayCardImmediate(pendingAction.cardId, p.playerId);
                                                }
                                                else if (pendingAction.type === "skill") {
                                                    handleUseSkillImmediate(pendingAction.skillTemplateId, p.playerId);
                                                }
                                                setPendingAction(null);
                                            }, style: {
                                                position: "absolute",
                                                left: `${x}px`,
                                                top: `${y}px`,
                                                transform: "translate(-50%, -50%)",
                                                cursor: canTarget && pendingAction ? "pointer" : "default",
                                            }, children: _jsxs("div", { style: {
                                                    width: "80px",
                                                    minHeight: "80px",
                                                    borderRadius: "8px",
                                                    border: `2px solid ${isHuman ? theme.accentGreen : theme.border}`,
                                                    background: p.status === "Alive" ? theme.surfaceCard : theme.bg,
                                                    boxShadow: isHuman
                                                        ? `0 0 12px ${theme.accentGreen}80`
                                                        : canTarget && pendingAction
                                                            ? `0 0 10px ${theme.accentBlue}99`
                                                            : effectForPlayer
                                                                ? effectForPlayer.kind === "fire"
                                                                    ? "0 0 12px 2px rgba(200,80,60,0.8)"
                                                                    : effectForPlayer.kind === "heal"
                                                                        ? "0 0 12px 2px rgba(60,180,100,0.8)"
                                                                        : effectForPlayer.kind === "shield"
                                                                            ? "0 0 12px 2px rgba(80,140,200,0.8)"
                                                                            : "0 0 8px 2px rgba(180,160,100,0.6)"
                                                                : "0 2px 8px rgba(0,0,0,0.4)",
                                                    overflow: "hidden",
                                                    opacity: canTarget ? 1 : 0.75,
                                                    transition: "box-shadow 0.15s ease",
                                                }, children: [state.gameMode === "team" && p.teamId && (_jsx("span", { style: {
                                                            position: "absolute",
                                                            top: "2px",
                                                            right: "4px",
                                                            fontSize: "10px",
                                                            fontWeight: 700,
                                                            color: p.teamId === "teamA" ? theme.accentBlue : theme.accentGreen,
                                                            zIndex: 1,
                                                        }, children: p.teamId === "teamA" ? "A" : "B" })), _jsxs("div", { style: {
                                                            width: "6px",
                                                            position: "absolute",
                                                            left: 0,
                                                            top: "18px",
                                                            bottom: "22px",
                                                            background: theme.bg,
                                                            borderRadius: "0 2px 2px 0",
                                                            overflow: "hidden",
                                                        }, children: [_jsx("div", { style: {
                                                                    position: "absolute",
                                                                    bottom: 0,
                                                                    left: 0,
                                                                    right: 0,
                                                                    height: `${hpPct}%`,
                                                                    background: state.gameMode === "team" && p.teamId
                                                                        ? p.teamId === "teamA"
                                                                            ? "#c41e3a"
                                                                            : "#1890ff"
                                                                        : theme.hpBar,
                                                                    minHeight: "4px",
                                                                } }), p.role.shield > 0 && (_jsx("div", { style: {
                                                                    position: "absolute",
                                                                    bottom: `${hpPct}%`,
                                                                    left: 0,
                                                                    right: 0,
                                                                    height: `${Math.min(shieldPct, 100 - hpPct)}%`,
                                                                    background: theme.shieldBar,
                                                                    minHeight: "2px",
                                                                } }))] }), _jsxs("div", { style: {
                                                            padding: "4px 4px 4px 10px",
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            minHeight: "44px",
                                                        }, children: [_jsx("span", { style: { fontSize: "9px", color: theme.textMuted }, children: p.playerId }), _jsx("span", { style: {
                                                                    fontSize: "10px",
                                                                    fontWeight: 600,
                                                                    textAlign: "center",
                                                                    lineHeight: 1.25,
                                                                    wordBreak: "break-word",
                                                                    overflowWrap: "break-word",
                                                                    maxWidth: "100%",
                                                                }, children: roleName(p) })] }), _jsxs("div", { style: {
                                                            padding: "2px 4px",
                                                            background: theme.bg,
                                                            borderTop: `1px solid ${theme.border}`,
                                                            fontSize: "9px",
                                                            textAlign: "center",
                                                            color: theme.textMuted,
                                                        }, children: [p.role.currentHp, "/", p.role.maxHp, p.role.shield > 0 && ` · 盾${p.role.shield}`] })] }) }, p.playerId));
                                    })] }), _jsxs("div", { style: {
                                    border: `2px solid ${theme.border}`,
                                    borderRadius: "12px",
                                    padding: "12px",
                                    background: theme.surface,
                                    boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                                }, children: [_jsxs("div", { style: {
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            marginBottom: "10px",
                                            flexWrap: "wrap",
                                            gap: "8px",
                                        }, children: [_jsx("span", { style: { fontSize: "14px", fontWeight: 600, color: theme.borderGold }, children: "\u624B\u724C" }), _jsxs("span", { style: { fontSize: "13px", color: theme.textMuted }, children: [human?.handCards.length ?? 0, " / ", human?.role.maxHp ?? 0] })] }), _jsx("div", { style: {
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: "10px",
                                        }, children: human && human.handCards.length > 0 ? (human.handCards.map((c) => (_jsxs("button", { onClick: () => human?.status === "Alive" && handlePlayCard(c), disabled: human?.status !== "Alive", style: {
                                                background: human?.status === "Alive" ? theme.surfaceCard : theme.bg,
                                                border: `2px solid ${human?.status === "Alive" ? theme.border : theme.bgLight}`,
                                                borderRadius: "8px",
                                                padding: "8px 10px",
                                                textAlign: "left",
                                                minWidth: "130px",
                                                cursor: human?.status === "Alive" ? "pointer" : "not-allowed",
                                                fontSize: "12px",
                                                color: theme.text,
                                                opacity: human?.status === "Alive" ? 1 : 0.6,
                                                boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                            }, children: [_jsx("div", { style: { fontWeight: 600 }, children: cardTitle(c, state) }), _jsx("div", { style: { fontSize: "11px", color: theme.textMuted }, children: cardDescription(c) })] }, c.instanceId)))) : human?.status !== "Alive" ? (_jsx("div", { style: { fontSize: "12px", color: theme.textMuted }, children: "\u5DF2\u9635\u4EA1\uFF0C\u65E0\u6CD5\u4F7F\u7528\u624B\u724C\u3002" })) : (_jsx("div", { style: { fontSize: "12px", color: theme.textMuted }, children: "\u624B\u724C\u4E3A\u7A7A" })) }), _jsxs("div", { style: { marginTop: "12px", display: "flex", gap: "10px", flexWrap: "wrap" }, children: [_jsx("button", { onClick: handleEndTurn, disabled: isGameOver(state) || inSkillUpgradePhase || inDefensePhase, style: {
                                                    padding: "8px 16px",
                                                    borderRadius: "8px",
                                                    border: "none",
                                                    background: theme.accentRed,
                                                    color: theme.text,
                                                    fontWeight: 600,
                                                    cursor: isGameOver(state) || inSkillUpgradePhase || inDefensePhase ? "not-allowed" : "pointer",
                                                    fontSize: "13px",
                                                    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                                                }, children: "\u7ED3\u675F\u56DE\u5408" }), _jsx("button", { onClick: () => setShowRestartConfirm(true), style: {
                                                    padding: "8px 16px",
                                                    borderRadius: "8px",
                                                    border: `2px solid ${theme.border}`,
                                                    background: "transparent",
                                                    color: theme.text,
                                                    cursor: "pointer",
                                                    fontSize: "13px",
                                                }, children: "\u91CD\u65B0\u5F00\u59CB" }), human && human.status !== "Alive" && !isGameOver(state) && (_jsx("button", { onClick: handleExitWhileDead, style: {
                                                    padding: "8px 16px",
                                                    borderRadius: "8px",
                                                    border: `2px solid ${theme.accentRed}`,
                                                    background: "transparent",
                                                    color: theme.accentRed,
                                                    cursor: "pointer",
                                                    fontSize: "13px",
                                                    fontWeight: 600,
                                                }, children: "\u9000\u51FA\u6E38\u620F" }))] }), human && (_jsxs("div", { style: {
                                            marginTop: "14px",
                                            borderTop: `1px solid ${theme.border}`,
                                            paddingTop: "10px",
                                        }, children: [_jsxs("div", { style: {
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    marginBottom: "6px",
                                                }, children: [_jsx("span", { style: { fontSize: "14px", fontWeight: 600, color: theme.borderGold }, children: "\u89D2\u8272\u6280\u80FD" }), _jsx("span", { style: { fontSize: "11px", color: theme.textMuted }, children: "\u70B9\u51FB\u6280\u80FD\u540E\u70B9\u9009\u76EE\u6807" })] }), _jsx("div", { style: {
                                                    display: "flex",
                                                    flexWrap: "wrap",
                                                    gap: "8px",
                                                }, children: human.role.skills.map((s) => {
                                                    const tmpl = getSkillTemplateById(s.templateId);
                                                    if (!tmpl)
                                                        return null;
                                                    const isOnCd = s.currentCooldown > 0;
                                                    return (_jsxs("button", { onClick: () => human?.status === "Alive" && handleUseSkill(s), disabled: isOnCd || isGameOver(state) || human?.status !== "Alive", style: {
                                                            background: isOnCd || human?.status !== "Alive" ? theme.bg : theme.surfaceCard,
                                                            border: `1px solid ${theme.border}`,
                                                            borderRadius: "6px",
                                                            padding: "6px 8px",
                                                            textAlign: "left",
                                                            minWidth: "150px",
                                                            cursor: isOnCd || human?.status !== "Alive" ? "not-allowed" : "pointer",
                                                            fontSize: "11px",
                                                            color: theme.text,
                                                            opacity: isOnCd || human?.status !== "Alive" ? 0.6 : 1,
                                                        }, children: [_jsx("div", { style: { fontWeight: 600 }, children: tmpl.name }), _jsx("div", { style: { fontSize: "10px", color: theme.textMuted, marginTop: "2px" }, children: tmpl.description }), _jsxs("div", { style: { fontSize: "10px", color: theme.textMuted, marginTop: "2px" }, children: ["CD: ", s.currentCooldown, " / Lv.", s.currentLevel, "/", state.currentTurn > 3 ? 10 : 3] })] }, s.templateId));
                                                }) })] }))] })] }), _jsxs("div", { style: {
                            border: `2px solid ${theme.border}`,
                            borderRadius: "10px",
                            padding: "12px",
                            background: theme.surface,
                            display: "flex",
                            flexDirection: "column",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                        }, children: [_jsx("div", { style: { marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: theme.borderGold }, children: "\u6218\u62A5" }), _jsx("div", { style: {
                                    flex: 1,
                                    overflowY: "auto",
                                    fontSize: "12px",
                                    color: theme.textMuted,
                                    maxHeight: "320px",
                                    lineHeight: 1.5,
                                }, children: log.length === 0 ? (_jsx("div", { children: "\u6682\u65E0\u8BB0\u5F55" })) : (log.map((l, idx) => _jsxs("div", { style: { marginBottom: "4px" }, children: ["\u00B7 ", l] }, idx))) })] })] })] }));
};
