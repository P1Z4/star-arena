import { ROLE_TEMPLATES } from "../data/characters";
import { CARD_TEMPLATES } from "../data/cards";
/** 团队模式超过3回合：进攻牌映射到最高级版本 */
const OFFENSIVE_CARD_MAX_MAP = {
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
export function isOffensiveCard(templateId) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === templateId);
    if (!tmpl)
        return false;
    if (tmpl.category === "Damage")
        return true;
    return tmpl.category === "Mixed" && tmpl.tags.includes("damage");
}
function getMaxLevelOffensiveId(templateId) {
    return OFFENSIVE_CARD_MAX_MAP[templateId] ?? templateId;
}
/** PLUS 加成：数值 +1 */
function applyPlusToParams(params) {
    const out = {};
    for (const [k, v] of Object.entries(params)) {
        out[k] = typeof v === "number" ? v + 1 : v;
    }
    return out;
}
let nextGameId = 1;
let nextCardInstanceId = 1;
function createRoleInstance(templateId) {
    const tmpl = ROLE_TEMPLATES.find((r) => r.id === templateId);
    if (!tmpl) {
        throw new Error(`Unknown role template: ${templateId}`);
    }
    const skills = tmpl.skills.map((s) => ({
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
function randomRoleId() {
    const idx = Math.floor(Math.random() * ROLE_TEMPLATES.length);
    return ROLE_TEMPLATES[idx].id;
}
function createCardInstance(templateId) {
    return {
        instanceId: `card_inst_${nextCardInstanceId++}`,
        templateId,
    };
}
function buildInitialDeck() {
    // Simple approach: 2 copies of each template
    const pile = [];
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
function ensureDeckHasAtLeast(drawPile, minCount) {
    while (drawPile.length < minCount) {
        const tmpl = CARD_TEMPLATES[Math.floor(Math.random() * CARD_TEMPLATES.length)];
        drawPile.push(createCardInstance(tmpl.id));
    }
}
export function createGame(optionsOrCount) {
    const options = typeof optionsOrCount === "number"
        ? { gameMode: "personal", playerCount: optionsOrCount }
        : optionsOrCount;
    const gameMode = options.gameMode;
    const playerCount = gameMode === "team" ? 8 : Math.min(8, Math.max(2, options.playerCount ?? 4));
    const humanRoleId = options.humanRoleId;
    const players = [];
    const humanSeat = 1;
    const teamAIds = new Set(["P1", "P2", "P3", "P4"]);
    const teamBIds = new Set(["P5", "P6", "P7", "P8"]);
    for (let i = 0; i < playerCount; i++) {
        const playerId = `P${i + 1}`;
        const roleId = i + 1 === humanSeat && humanRoleId
            ? humanRoleId
            : randomRoleId();
        const roleInstance = createRoleInstance(roleId);
        const teamId = gameMode === "team"
            ? teamAIds.has(playerId)
                ? "teamA"
                : "teamB"
            : undefined;
        players.push({
            playerId,
            seatNumber: i + 1,
            status: "Alive",
            role: roleInstance,
            handCards: [],
            totalUsedSkillPoints: 0,
            damageThisTurn: 0,
            damageLastTurn: 0,
            isBot: i + 1 !== humanSeat,
            teamId,
            totalDamageDealt: 0,
            totalDamageReceived: 0,
            kills: 0,
        });
    }
    const deck = buildInitialDeck();
    const state = {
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
export function getTeamId(state, playerId) {
    return state.players.find((p) => p.playerId === playerId)?.teamId;
}
/** True if both players are on the same team (and game is team mode). */
export function isSameTeam(state, playerIdA, playerIdB) {
    if (state.gameMode !== "team")
        return false;
    const tA = getTeamId(state, playerIdA);
    const tB = getTeamId(state, playerIdB);
    return tA != null && tA === tB;
}
/** Alive players that can be targeted for damage (exclude self and teammates in team mode). */
export function getValidDamageTargets(state, sourcePlayerId) {
    const alive = getAlivePlayers(state);
    return alive.filter((p) => p.playerId !== sourcePlayerId &&
        !isSameTeam(state, sourcePlayerId, p.playerId));
}
function getAlivePlayers(state) {
    return state.players.filter((p) => p.status === "Alive");
}
function applyDamage(state, source, target, amount, bypassShield) {
    if (amount <= 0)
        return;
    if (target.status !== "Alive")
        return;
    if (state.gameMode === "team" &&
        source &&
        source.teamId != null &&
        source.teamId === target.teamId) {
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
    if (remaining <= 0)
        return;
    // First consume shield, then HP (unless piercing)
    if (!bypassShield && target.role.shield > 0) {
        const absorbed = Math.min(target.role.shield, remaining);
        target.role.shield -= absorbed;
        remaining -= absorbed;
    }
    if (remaining <= 0)
        return;
    // Cheat death: if would die, set to 1 HP instead (one-time)
    if (target.role.ignoreNextLethal &&
        target.role.currentHp - remaining <= 0) {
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
        if (source)
            source.kills = (source.kills ?? 0) + 1;
        if (!state.deathOrder)
            state.deathOrder = [];
        state.deathOrder.push(target.playerId);
        // 角色死亡后立刻失去所有手牌，且不可成为攻击目标、不可发起攻击（getValidDamageTargets 仅含存活者）
        for (const c of target.handCards) {
            state.deckState.discardPile.push(c);
        }
        target.handCards = [];
        state.alivePlayerCount = getAlivePlayers(state).length;
    }
}
function healPlayer(target, amount) {
    if (amount <= 0)
        return;
    if (target.status !== "Alive")
        return;
    target.role.currentHp = Math.min(target.role.maxHp, target.role.currentHp + amount);
}
function addShield(target, amount) {
    if (amount <= 0)
        return;
    if (target.status !== "Alive")
        return;
    target.role.shield += amount;
}
function getSkillTemplate(skill) {
    for (const role of ROLE_TEMPLATES) {
        const found = role.skills.find((s) => s.id === skill.templateId);
        if (found)
            return { tmpl: found };
    }
    return { tmpl: undefined };
}
function resolveSkillEffect(state, player, skill, explicitTarget) {
    const { tmpl } = getSkillTemplate(skill);
    if (!tmpl)
        return;
    const damageTargets = getValidDamageTargets(state, player.playerId);
    switch (tmpl.effectScriptId) {
        case "skill_damage_single": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 1;
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            applyDamage(state, player, target, damage);
            break;
        }
        case "skill_damage_all": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 1;
            for (const t of damageTargets) {
                applyDamage(state, player, t, damage);
            }
            break;
        }
        case "skill_self_shield": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const shield = cfg?.powerValue ?? 1;
            addShield(player, shield);
            break;
        }
        case "skill_damage_and_heal_self": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const value = cfg?.powerValue ?? 2;
            const damage = value;
            const heal = Math.max(1, Math.floor(value / 2));
            if (damageTargets.length > 0) {
                const target = explicitTarget &&
                    damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                    ? explicitTarget
                    : damageTargets[Math.floor(Math.random() * damageTargets.length)];
                applyDamage(state, player, target, damage);
            }
            healPlayer(player, heal);
            break;
        }
        case "skill_damage_and_stun": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 2;
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            applyDamage(state, player, target, damage);
            break;
        }
        case "skill_piercing_damage": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 2;
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            applyDamage(state, player, target, damage, true);
            break;
        }
        case "skill_damage_two_random": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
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
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 2;
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            applyDamage(state, player, target, damage);
            break;
        }
        case "skill_damage_inverse_hp": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const baseDamage = cfg?.powerValue ?? 2;
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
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
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 1;
            for (const t of damageTargets) {
                applyDamage(state, player, t, damage);
            }
            const shieldAmount = cfg?.extraParams?.shield ?? 1;
            addShield(player, Number(shieldAmount));
            break;
        }
        case "skill_chain_damage": {
            const cfg = tmpl.levelConfigs.find((c) => c.level === skill.currentLevel);
            const damage = cfg?.powerValue ?? 1;
            if (damageTargets.length === 0)
                return;
            let currentTarget = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            applyDamage(state, player, currentTarget, damage);
            break;
        }
        default:
        // Other specialised effects (silence, slow, poison, etc.) not yet implemented.
    }
}
function resolveSimpleCardEffect(state, player, card, explicitTarget) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
    if (!tmpl)
        return;
    const isPlus = state.gameMode === "team" &&
        state.currentTurn > 3 &&
        !isOffensiveCard(card.templateId);
    const params = isPlus ? applyPlusToParams(tmpl.baseParams) : tmpl.baseParams;
    const others = getAlivePlayers(state).filter((p) => p.playerId !== player.playerId);
    const damageTargets = getValidDamageTargets(state, player.playerId);
    switch (tmpl.effectScriptId) {
        case "card_damage_single": {
            const damage = Number(params.damage ?? 1);
            if (damageTargets.length === 0)
                return;
            const target = explicitTarget &&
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
                const target = explicitTarget &&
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
            if (damageTargets.length === 0)
                break;
            const target = explicitTarget &&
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
            for (const t of damageTargets)
                applyDamage(state, player, t, damageOthers);
            if (damageSelf > 0)
                applyDamage(state, null, player, damageSelf);
            break;
        }
        case "card_regen_self": {
            const healPerTurn = Number(params.healPerTurn ?? 1);
            const duration = Number(params.duration ?? 2);
            for (let i = 0; i < duration; i++)
                healPlayer(player, healPerTurn);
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
            const heal = player.role.currentHp <= lowHpThreshold ? lowHpHeal : normalHeal;
            healPlayer(player, heal);
            break;
        }
        case "card_cheat_death": {
            if (player.status === "Alive")
                player.role.ignoreNextLethal = true;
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
            if (damageTargets.length === 0)
                break;
            const target = explicitTarget &&
                damageTargets.some((p) => p.playerId === explicitTarget.playerId)
                ? explicitTarget
                : damageTargets[Math.floor(Math.random() * damageTargets.length)];
            const dmg = target.role.currentHp <= executeThreshold ? executeDamage : baseDamage;
            applyDamage(state, player, target, dmg);
            break;
        }
        default:
        // Other effects not implemented in this prototype.
    }
}
/** 超过3回合后技能等级上限为10，否则为3。 */
function getSkillMaxLevel(state) {
    return state.currentTurn > 3 ? 10 : 3;
}
/** 超过3回合时应用一次：技能等级上限10，全员最大血量+5、当前血量+5（不超过新上限）、护盾+5。
 * 团队模式额外：手牌中进攻牌升级为最高级；之后抽到的进攻牌仅最高级；非进攻牌变为 PLUS（+1 属性）。 */
function applyRound3BonusIfNeeded(state) {
    if (state.currentTurn <= 3 || state.round3BonusApplied)
        return;
    state.round3BonusApplied = true;
    for (const p of state.players) {
        p.role.maxHp += 5;
        p.role.currentHp = Math.min(p.role.currentHp + 5, p.role.maxHp);
        p.role.shield += 5;
    }
    if (state.gameMode === "team") {
        for (const p of state.players) {
            for (const c of p.handCards) {
                if (isOffensiveCard(c.templateId)) {
                    c.templateId = getMaxLevelOffensiveId(c.templateId);
                }
            }
        }
    }
}
function drawPhase(state) {
    state.currentPhase = "Draw";
    state.currentTurn += 1;
    applyRound3BonusIfNeeded(state);
    const alive = getAlivePlayers(state);
    const drawPile = state.deckState.drawPile;
    for (const p of alive.sort((a, b) => a.seatNumber - b.seatNumber)) {
        const maxHp = p.role.maxHp;
        const need = Math.max(0, maxHp - p.handCards.length);
        if (need <= 0)
            continue;
        ensureDeckHasAtLeast(drawPile, alive.length);
        for (let i = 0; i < need; i++) {
            if (drawPile.length === 0) {
                ensureDeckHasAtLeast(drawPile, alive.length);
            }
            const card = drawPile.pop();
            if (card) {
                if (state.gameMode === "team" &&
                    state.currentTurn > 3 &&
                    isOffensiveCard(card.templateId)) {
                    card.templateId = getMaxLevelOffensiveId(card.templateId);
                }
                p.handCards.push(card);
            }
        }
    }
}
/** Bots play ALL cards in hand and use EVERY skill that is off CD (each once). */
const BOT_PREFER_TARGET_HUMAN_CHANCE = 0.6; // When picking single target, 60% target human if alive
function skillUpgradePhase(state, humanPlayerId) {
    state.currentPhase = "SkillUpgrade";
    const alive = getAlivePlayers(state);
    const skillMaxLevel = getSkillMaxLevel(state);
    for (const p of alive) {
        const skillPoints = state.currentTurn === 1 ? 1 : p.damageLastTurn;
        p.pendingSkillPoints = Math.max(0, skillPoints);
    }
    // Auto-allocate for bots only
    for (const p of alive) {
        if (humanPlayerId && p.playerId === humanPlayerId)
            continue;
        let remaining = p.pendingSkillPoints ?? 0;
        while (remaining > 0) {
            const upgradable = p.role.skills.filter((s) => s.currentLevel < skillMaxLevel);
            if (upgradable.length === 0)
                break;
            const chosen = upgradable[Math.floor(Math.random() * upgradable.length)];
            chosen.currentLevel += 1;
            p.totalUsedSkillPoints += 1;
            remaining -= 1;
        }
        p.pendingSkillPoints = 0;
    }
}
function tickCooldowns(state) {
    for (const p of state.players) {
        for (const s of p.role.skills) {
            if (s.currentCooldown > 0) {
                s.currentCooldown -= 1;
            }
        }
    }
}
function actionPhase(state) {
    state.currentPhase = "Action";
    const alive = getAlivePlayers(state);
    // Reset current turn damage
    for (const p of alive) {
        p.damageThisTurn = 0;
    }
    // Simple bot behaviour: each alive player tries to play up to 1 random card.
    for (const p of alive) {
        if (p.handCards.length === 0)
            continue;
        const idx = Math.floor(Math.random() * p.handCards.length);
        const card = p.handCards.splice(idx, 1)[0];
        resolveSimpleCardEffect(state, p, card);
        state.deckState.discardPile.push(card);
    }
    endActionPhase(state);
}
function endActionPhase(state) {
    // End of action phase: copy damageThisTurn -> damageLastTurn, tick cooldowns.
    for (const p of state.players) {
        p.damageLastTurn = p.damageThisTurn;
        p.damageThisTurn = 0;
    }
    tickCooldowns(state);
}
export function runOneTurn(state) {
    if (state.alivePlayerCount <= 1)
        return;
    drawPhase(state);
    skillUpgradePhase(state);
    actionPhase(state);
}
// --- UI-oriented helpers ---
/** Run draw + skill-upgrade (bots auto-allocate; human keeps pendingSkillPoints). Does NOT advance to Action. */
export function startTurnForHumanControl(state, humanPlayerId) {
    if (state.alivePlayerCount <= 1)
        return;
    drawPhase(state);
    skillUpgradePhase(state, humanPlayerId);
    // Stay in SkillUpgrade until UI calls advanceToActionPhase
}
/** Spend one human skill point on a skill. Returns true if spent. */
export function allocateSkillPoint(state, playerId, skillTemplateId) {
    const player = state.players.find((p) => p.playerId === playerId);
    if (!player)
        return false;
    if (player.status !== "Alive")
        return false;
    const points = player.pendingSkillPoints ?? 0;
    if (points <= 0)
        return false;
    const skill = player.role.skills.find((s) => s.templateId === skillTemplateId);
    if (!skill)
        return false;
    const skillMaxLevel = getSkillMaxLevel(state);
    if (skill.currentLevel >= skillMaxLevel)
        return false;
    skill.currentLevel += 1;
    player.totalUsedSkillPoints += 1;
    player.pendingSkillPoints = points - 1;
    return true;
}
/** Move from SkillUpgrade to Action phase and reset pendingSkillPoints. */
export function advanceToActionPhase(state) {
    state.currentPhase = "Action";
    const alive = getAlivePlayers(state);
    for (const p of state.players) {
        p.pendingSkillPoints = 0;
        p.damageThisTurn = 0;
    }
}
/** Human plays one card by instanceId. Returns true if played. */
export function playCardForPlayer(state, playerId, cardInstanceId, targetPlayerId) {
    const player = state.players.find((p) => p.playerId === playerId);
    if (!player)
        return false;
    if (player.status !== "Alive")
        return false;
    const idx = player.handCards.findIndex((c) => c.instanceId === cardInstanceId);
    if (idx === -1)
        return false;
    const card = player.handCards.splice(idx, 1)[0];
    const target = targetPlayerId &&
        state.players.find((p) => p.playerId === targetPlayerId && p.status === "Alive");
    resolveSimpleCardEffect(state, player, card, target);
    state.deckState.discardPile.push(card);
    return true;
}
/** Human uses a role skill by templateId. Returns true if used. */
export function useSkillForPlayer(state, playerId, skillTemplateId, targetPlayerId) {
    const player = state.players.find((p) => p.playerId === playerId);
    if (!player)
        return false;
    if (player.status !== "Alive")
        return false;
    const skill = player.role.skills.find((s) => s.templateId === skillTemplateId);
    if (!skill)
        return false;
    if (skill.currentCooldown > 0)
        return false;
    const target = targetPlayerId &&
        state.players.find((p) => p.playerId === targetPlayerId && p.status === "Alive");
    resolveSkillEffect(state, player, skill, target);
    const { tmpl } = getSkillTemplate(skill);
    const levelCfg = tmpl?.levelConfigs.find((c) => c.level === skill.currentLevel);
    const cd = levelCfg?.cooldown ?? tmpl?.baseCooldown ?? 1;
    skill.currentCooldown = Math.max(1, cd);
    skill.timesUsed += 1;
    return true;
}
/** Pick a single target for damage from valid targets; prefers human with BOT_PREFER_TARGET_HUMAN_CHANCE. */
function pickBotTarget(validTargets, humanPlayerId) {
    if (validTargets.length === 0)
        return null;
    const human = validTargets.find((x) => x.playerId === humanPlayerId);
    if (human && Math.random() < BOT_PREFER_TARGET_HUMAN_CHANCE) {
        return human.playerId;
    }
    return validTargets[Math.floor(Math.random() * validTargets.length)].playerId;
}
/** Returns all bot actions: for each bot, every skill with CD=0 (once each), then every card in hand. Does not modify state. In team mode, damage targets only enemies. */
export function getBotActionsForTurn(state, humanPlayerId) {
    const alive = getAlivePlayers(state);
    const actions = [];
    for (const p of alive) {
        if (p.playerId === humanPlayerId)
            continue;
        const damageTargets = getValidDamageTargets(state, p.playerId);
        // 1) All skills with CD=0, each once (damage skills need enemy target)
        for (const skill of p.role.skills) {
            if (skill.currentCooldown > 0)
                continue;
            const { tmpl } = getSkillTemplate(skill);
            if (!tmpl)
                continue;
            const needsTarget = tmpl.targetType === "SingleOther" || tmpl.targetType === "MultipleOthers";
            const targetPlayerId = needsTarget && damageTargets.length > 0
                ? pickBotTarget(damageTargets, humanPlayerId)
                : null;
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
            const needsSingleTarget = tmpl &&
                (tmpl.effectScriptId === "card_damage_single" ||
                    tmpl.effectScriptId === "card_piercing_damage_single" ||
                    tmpl.effectScriptId === "card_damage_and_heal_self");
            const targetPlayerId = needsSingleTarget && damageTargets.length > 0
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
    return actions;
}
/** Apply a single bot card play (removes card from bot hand and resolves effect). */
export function applySingleBotCard(state, botId, cardInstanceId, targetPlayerId) {
    const bot = state.players.find((p) => p.playerId === botId);
    if (!bot || bot.status !== "Alive")
        return false;
    const idx = bot.handCards.findIndex((c) => c.instanceId === cardInstanceId);
    if (idx === -1)
        return false;
    const card = bot.handCards.splice(idx, 1)[0];
    const target = targetPlayerId &&
        state.players.find((p) => p.playerId === targetPlayerId && p.status === "Alive");
    resolveSimpleCardEffect(state, bot, card, target ?? undefined);
    state.deckState.discardPile.push(card);
    return true;
}
/** Apply a single bot skill use. */
export function applySingleBotSkill(state, botId, skillTemplateId, targetPlayerId) {
    return useSkillForPlayer(state, botId, skillTemplateId, targetPlayerId ?? undefined);
}
/** Get skill description for log. */
export function getSkillEffectSummary(skillTemplateId) {
    for (const role of ROLE_TEMPLATES) {
        const s = role.skills.find((sk) => sk.id === skillTemplateId);
        if (s)
            return s.description;
    }
    return "";
}
/** Call after all bot actions are processed to end the action phase. */
export function finishBotPhaseAndEndTurn(state) {
    endActionPhase(state);
}
/** Get short effect summary for a card (for log). */
export function getCardEffectSummary(cardTemplateId) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
    if (!tmpl)
        return "";
    return tmpl.description;
}
/** Check if a card is defensive (can be played when you are the target of an attack). */
export function isCardDefensive(cardTemplateId) {
    const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
    if (!tmpl)
        return false;
    if (tmpl.category === "SelfDefence")
        return true;
    const id = tmpl.effectScriptId;
    return (id === "card_shield_self" ||
        id === "card_heal_self" ||
        id === "card_one_hit_immunity" ||
        id === "card_damage_reduction" ||
        id === "card_hp_to_shield" ||
        id === "card_cleanse_and_heal");
}
/** Check if a skill is defensive. */
export function isSkillDefensive(skillTemplateId) {
    for (const role of ROLE_TEMPLATES) {
        const s = role.skills.find((sk) => sk.id === skillTemplateId);
        if (s)
            return s.category === "SelfDefence" || s.targetType === "Self";
    }
    return false;
}
/** If target is a bot and has a defensive card or off-CD defensive skill, use one at random before taking damage. Returns what was used for logging. */
export function tryBotDefend(state, targetPlayerId) {
    const target = state.players.find((p) => p.playerId === targetPlayerId && p.status === "Alive");
    if (!target || !target.isBot)
        return { defended: false };
    const defensiveCards = target.handCards.filter((c) => isCardDefensive(c.templateId));
    const defensiveSkills = target.role.skills.filter((s) => isSkillDefensive(s.templateId) && s.currentCooldown === 0);
    if (defensiveCards.length === 0 && defensiveSkills.length === 0) {
        return { defended: false };
    }
    const useCard = defensiveCards.length > 0 &&
        (defensiveSkills.length === 0 || Math.random() < 0.5);
    if (useCard && defensiveCards.length > 0) {
        const card = defensiveCards[Math.floor(Math.random() * defensiveCards.length)];
        const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
        const name = tmpl?.name ?? card.templateId;
        const ok = playCardForPlayer(state, target.playerId, card.instanceId);
        if (ok)
            return { defended: true, usedCardName: name };
        return { defended: false };
    }
    if (defensiveSkills.length > 0) {
        const skill = defensiveSkills[Math.floor(Math.random() * defensiveSkills.length)];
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
export function resolveBotsAndEndActionPhase(state, humanPlayerId, onBotPlay) {
    const alive = getAlivePlayers(state);
    for (const p of alive) {
        if (humanPlayerId && p.playerId === humanPlayerId)
            continue;
        if (p.handCards.length === 0)
            continue;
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
export function isGameOver(state) {
    if (state.gameMode === "team") {
        const alive = getAlivePlayers(state);
        const teamAAlive = alive.some((p) => p.teamId === "teamA");
        const teamBAlive = alive.some((p) => p.teamId === "teamB");
        return !teamAAlive || !teamBAlive;
    }
    return state.alivePlayerCount <= 1;
}
export function computeWinners(state) {
    if (!isGameOver(state))
        return [];
    const alive = getAlivePlayers(state);
    if (state.gameMode === "team") {
        const winningTeam = alive.length > 0 ? alive[0].teamId : undefined;
        state.winnerPlayerIds = state.players
            .filter((p) => p.teamId === winningTeam)
            .map((p) => p.playerId);
        return state.winnerPlayerIds;
    }
    state.winnerPlayerIds = alive.map((p) => p.playerId);
    return state.winnerPlayerIds;
}
