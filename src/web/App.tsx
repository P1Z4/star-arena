import React, { useMemo, useState, useCallback, useRef } from "react";
import { GameState, PlayerInGame, CardInstance, SkillInstance } from "../models";
import {
  createGame,
  startTurnForHumanControl,
  playCardForPlayer,
  useSkillForPlayer,
  allocateSkillPoint,
  advanceToActionPhase,
  getBotActionsForTurn,
  getValidDamageTargets,
  applySingleBotCard,
  applySingleBotSkill,
  tryBotDefend,
  finishBotPhaseAndEndTurn,
  getCardEffectSummary,
  getSkillEffectSummary,
  isCardDefensive,
  isSkillDefensive,
  isOffensiveCard,
  isGameOver,
  computeWinners,
  type BotAction,
} from "../engine/game";
import type { GameMode } from "../models";
import { CARD_TEMPLATES } from "../data/cards";
import { ROLE_TEMPLATES } from "../data/characters";
import { EffectOverlay, type EffectKind } from "./EffectOverlay";
import type { RoleTemplate, SkillTemplate } from "../models";
import {
  getUserState,
  setUserState,
  addCurrency,
  onGameEnd,
  isRoleUnlocked,
  getFreeUnlockTokens,
  unlockRoleWithCurrency,
  unlockRoleWithGames,
} from "./userState";

const HUMAN_PLAYER_ID = "P1";
let effectIdCounter = 1;

type PendingAction =
  | { type: "card"; cardId: string }
  | { type: "skill"; skillTemplateId: string }
  | null;

interface ActiveEffect {
  id: number;
  kind: EffectKind;
  playerId: string;
}

interface PendingBotAttack {
  botId: string;
  targetPlayerId: string;
  effectSummary: string;
  card?: { cardInstanceId: string; cardName: string };
  skill?: { skillTemplateId: string; skillName: string };
}

interface EffectOverlayState {
  kind: EffectKind;
  sourceLabel: string;
  targetLabel: string | null;
  cardOrSkillName: string;
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

/** Shuffle array in-place (Fisher-Yates). */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getPlayer(state: GameState, playerId: string): PlayerInGame | undefined {
  return state.players.find((p) => p.playerId === playerId);
}

function cardTitle(card: CardInstance, state?: GameState | null): string {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
  const base = tmpl ? tmpl.name : card.templateId;
  const isPlus =
    state?.gameMode === "team" &&
    state?.currentTurn != null &&
    state.currentTurn > 3 &&
    !isOffensiveCard(card.templateId);
  return isPlus ? `${base}+` : base;
}

function cardDescription(card: CardInstance): string {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
  return tmpl ? tmpl.description : "";
}

function roleName(player: PlayerInGame): string {
  const tmpl = ROLE_TEMPLATES.find((r) => r.id === player.role.templateId);
  return tmpl ? tmpl.name : player.role.templateId;
}

function getSkillTemplateById(skillTemplateId: string) {
  for (const role of ROLE_TEMPLATES) {
    const skill = role.skills.find((s) => s.id === skillTemplateId);
    if (skill) return skill;
  }
  return undefined;
}

function cardNeedsTarget(card: CardInstance): boolean {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
  if (!tmpl) return false;
  return (
    tmpl.effectScriptId === "card_damage_single" ||
    tmpl.effectScriptId === "card_piercing_damage_single" ||
    tmpl.effectScriptId === "card_damage_and_heal_self"
  );
}

function isDamageCard(cardTemplateId: string): boolean {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === cardTemplateId);
  if (!tmpl) return false;
  return (
    tmpl.effectScriptId === "card_damage_single" ||
    tmpl.effectScriptId === "card_piercing_damage_single" ||
    tmpl.effectScriptId === "card_damage_and_heal_self" ||
    tmpl.effectScriptId === "card_damage_all" ||
    tmpl.effectScriptId === "card_execute_style"
  );
}

function isDamageSkill(skillTemplateId: string): boolean {
  const tmpl = getSkillTemplateById(skillTemplateId);
  if (!tmpl) return false;
  return (
    tmpl.effectScriptId === "skill_damage_single" ||
    tmpl.effectScriptId === "skill_damage_all" ||
    tmpl.effectScriptId === "skill_damage_and_heal_self"
  );
}

function inferEffectKindFromCard(card: CardInstance): EffectKind {
  const tmpl = CARD_TEMPLATES.find((c) => c.id === card.templateId);
  if (!tmpl) return "damage";
  if (tmpl.tags.includes("fire")) return "fire";
  if (tmpl.tags.includes("shadow") || tmpl.tags.includes("dark")) return "dark";
  if (tmpl.tags.includes("light") || tmpl.tags.includes("piercing")) return "light";
  if (tmpl.tags.includes("lightning")) return "lightning";
  if (tmpl.tags.includes("poison") || tmpl.tags.includes("dot")) return "poison";
  if (tmpl.effectScriptId === "card_piercing_damage_single") return "pierce";
  if (tmpl.category === "SelfDefence") return "shield";
  if (tmpl.category === "Buff") return "buff";
  if (tmpl.category === "Control") return "control";
  if (tmpl.effectScriptId === "card_heal_self" || tmpl.tags.includes("heal"))
    return "heal";
  return "damage";
}

function inferEffectKindFromSkill(skill: SkillInstance): EffectKind {
  const tmpl = getSkillTemplateById(skill.templateId);
  if (!tmpl) return "damage";
  if (tmpl.category === "SelfDefence") return "shield";
  if (tmpl.category === "Buff") return "buff";
  if (tmpl.category === "Control") return "control";
  const n = tmpl.name.toLowerCase();
  if (n.includes("flame") || n.includes("fire") || n.includes("burn")) return "fire";
  if (n.includes("ice") || n.includes("frost")) return "ice";
  if (n.includes("shadow") || n.includes("dark") || n.includes("curse")) return "dark";
  if (n.includes("light") || n.includes("holy") || n.includes("divine")) return "light";
  if (n.includes("lightning") || n.includes("thunder")) return "lightning";
  if (n.includes("poison")) return "poison";
  if (tmpl.category === "Damage" || tmpl.category === "Mixed") return "damage";
  return "damage";
}

function skillDescription(skillTemplateId: string): string {
  const tmpl = getSkillTemplateById(skillTemplateId);
  return tmpl?.description ?? "";
}

type BotActionItem = BotAction;

type AppScreen = "login" | "start" | "characterSelect" | "game";

const HELP_RULES = `游戏规则

回合流程
1. 补牌阶段：按玩家号 1→8 依次抽牌，手牌数补至等于最大血量。
2. 技能升级阶段（30 秒）：根据上回合造成的伤害获得技能点，可给任意技能升级；超时未用的点数将随机分配。
3. 行动阶段（20 秒）：可打出手牌、使用 CD 为 0 的技能；可指定目标（单体伤害需选敌方）。

个人对决：4 人混战，最后存活者胜。
团队对决：4v4，P1–P4 为 A 队、P5–P8 为 B 队；仅可对敌方造成伤害，可为队友治疗/护盾。一方全灭即败。

阵亡：血量≤0 后不可再使用手牌与技能，不可被选为伤害目标（复活类除外）。
手牌：从中央牌堆抽取，仅自己可见；使用后进入弃牌堆。牌堆不足时系统会随机生成新牌。`;

function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <div
      style={{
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
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h3 style={{ margin: 0, fontSize: "18px" }}>规则与手牌说明</h3>
        <button
          onClick={onClose}
          style={{
            padding: "6px 12px",
            borderRadius: "6px",
            border: "1px solid #475569",
            background: "#1e293b",
            color: "#e5e7eb",
            cursor: "pointer",
          }}
        >
          关闭
        </button>
      </div>
      <div style={{ whiteSpace: "pre-wrap", marginBottom: "24px", lineHeight: 1.6 }}>
        {HELP_RULES}
      </div>
      <h4 style={{ marginBottom: "8px", fontSize: "14px" }}>全部手牌（名称 · 效果）</h4>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {CARD_TEMPLATES.map((c) => (
          <div
            key={c.id}
            style={{
              padding: "10px",
              background: "#1e293b",
              borderRadius: "8px",
              borderLeft: "3px solid #475569",
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: "4px" }}>{c.name}</div>
            <div style={{ fontSize: "12px", color: "#94a3b8" }}>{c.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CharacterDetailPanel({
  role,
  unlocked,
  freeUnlockTokens,
  currency,
  onLock,
  onUnlockWithCurrency,
  onUnlockWithGames,
  onBack,
}: {
  role: RoleTemplate;
  unlocked: boolean;
  freeUnlockTokens: number;
  currency: number;
  onLock: () => void;
  onUnlockWithCurrency: () => void;
  onUnlockWithGames: () => void;
  onBack: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const portraitSrc = `/role-portraits/${role.id}.png`;
  // DEBUG: log attempted URL when component mounts
  React.useEffect(() => {
    const fullUrl = `${window.location.origin}${portraitSrc}`;
    console.log(`[Portrait DEBUG] Role: ${role.name} (${role.id})`);
    console.log(`[Portrait DEBUG] Relative path: ${portraitSrc}`);
    console.log(`[Portrait DEBUG] Full URL: ${fullUrl}`);
  }, [role.id, role.name, portraitSrc]);
  return (
    <div
      style={{
        marginTop: "16px",
        padding: "20px",
        background: "#1e293b",
        borderRadius: "12px",
        border: "2px solid #475569",
      }}
    >
      <div style={{ display: "flex", gap: "20px", marginBottom: "16px", flexWrap: "wrap" }}>
        <div
          style={{
            width: "120px",
            height: "120px",
            borderRadius: "12px",
            overflow: "hidden",
            background: "#0f172a",
            flexShrink: 0,
          }}
        >
          {!imgError ? (
            <img
              src={portraitSrc}
              alt={role.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              onLoad={() => console.log(`[Portrait DEBUG] ✓ Loaded: ${portraitSrc}`)}
              onError={(e) => {
                setImgError(true);
                console.warn(`[Portrait DEBUG] ✗ Failed to load: ${portraitSrc}`);
                console.warn(`[Portrait DEBUG] Full URL was: ${window.location.origin}${portraitSrc}`);
                console.warn(`[Portrait DEBUG] Check: file must be in public/role-portraits/${role.id}.png`);
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(160deg, #475569 0%, #1e293b 50%, #0f172a 100%)",
                color: "#94a3b8",
              }}
              title={`Failed to load: ${portraitSrc} — Expected: public/role-portraits/${role.id}.png`}
            >
              <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ display: "block", flex: 1 }} preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="portraitBg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#64748b" />
                    <stop offset="100%" stopColor="#334155" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="48" fill="url(#portraitBg)" stroke="#475569" strokeWidth="2" />
                <text x="50" y="58" textAnchor="middle" fill="#e2e8f0" fontSize="36" fontWeight="700" fontFamily="system-ui, sans-serif">
                  {role.name.charAt(0)}
                </text>
              </svg>
              <div style={{ fontSize: "9px", padding: "4px", textAlign: "center", color: "#94a3b8", wordBreak: "break-all" }}>
                DEBUG: {portraitSrc}
              </div>
            </div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: "200px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "20px" }}>{role.name}</h3>
          <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>{role.description}</p>
          <p style={{ margin: "8px 0 0 0", fontSize: "13px" }}>最大血量：{role.maxHp}</p>
        </div>
      </div>
      <div style={{ marginBottom: "16px" }}>
        <h4 style={{ margin: "0 0 8px 0", fontSize: "14px" }}>技能（CD 与效果）</h4>
        {role.skills.map((s: SkillTemplate) => (
          <div
            key={s.id}
            style={{
              padding: "10px",
              background: "#0f172a",
              borderRadius: "8px",
              marginBottom: "8px",
            }}
          >
            <div style={{ fontWeight: 600 }}>{s.name}</div>
            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
              CD：{s.baseCooldown} 回合 · 最高等级 {s.maxLevel}
            </div>
            <div style={{ fontSize: "12px", marginTop: "4px" }}>{s.description}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <button
          onClick={onBack}
          style={{
            padding: "10px 20px",
            borderRadius: "8px",
            border: "1px solid #475569",
            background: "transparent",
            color: "#e5e7eb",
            cursor: "pointer",
          }}
        >
          返回列表
        </button>
        {unlocked ? (
          <button
            onClick={onLock}
            style={{
              padding: "12px 24px",
              borderRadius: "8px",
              border: "none",
              background: "#dc2626",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            锁定并进入游戏
          </button>
        ) : (
          <>
            <button
              onClick={onUnlockWithCurrency}
              disabled={currency < 1280}
              style={{
                padding: "12px 24px",
                borderRadius: "8px",
                border: "none",
                background: currency >= 1280 ? "#f97316" : "#334155",
                color: "#fff",
                fontWeight: 700,
                cursor: currency >= 1280 ? "pointer" : "not-allowed",
                fontSize: "14px",
                opacity: currency >= 1280 ? 1 : 0.6,
              }}
            >
              1280 金币解锁
            </button>
            <button
              onClick={onUnlockWithGames}
              disabled={freeUnlockTokens <= 0}
              style={{
                padding: "12px 24px",
                borderRadius: "8px",
                border: "2px solid #22c55e",
                background: "transparent",
                color: freeUnlockTokens > 0 ? "#22c55e" : "#64748b",
                fontWeight: 700,
                cursor: freeUnlockTokens > 0 ? "pointer" : "not-allowed",
                fontSize: "14px",
                opacity: freeUnlockTokens > 0 ? 1 : 0.6,
              }}
            >
              免费解锁（50局）{freeUnlockTokens > 0 ? `(剩余${freeUnlockTokens}次)` : ""}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export const App: React.FC = () => {
  const [user, setUser] = useState(() => getUserState());
  const [screen, setScreen] = useState<AppScreen>(user.isLoggedIn ? "start" : "login");
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [previewRoleId, setPreviewRoleId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState<{ yuan: number; coins: number } | null>(null);

  const [state, setState] = useState<GameState | null>(null);

  const human = useMemo(
    () => (state ? getPlayer(state, HUMAN_PLAYER_ID) : undefined),
    [state]
  );

  const validDamageTargetIds = useMemo(
    () =>
      state
        ? new Set(
            getValidDamageTargets(state, HUMAN_PLAYER_ID).map((p) => p.playerId)
          )
        : new Set<string>(),
    [state]
  );

  const [log, setLog] = useState<string[]>([]);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [effects, setEffects] = useState<ActiveEffect[]>([]);
  const [effectOverlay, setEffectOverlay] = useState<EffectOverlayState | null>(null);
  const [pendingBotAttack, setPendingBotAttack] = useState<PendingBotAttack | null>(null);
  const [botActionQueue, setBotActionQueue] = useState<BotActionItem[]>([]);
  const [showRound3AwakeningPrompt, setShowRound3AwakeningPrompt] = useState(false);
  const stateRef = useRef<GameState | null>(state);
  stateRef.current = state;

  const appendLog = (msg: string) => {
    setLog((prev) => [...prev, msg].slice(-20));
  };

  const showEffectOverlay = useCallback(
    (kind: EffectKind, sourceLabel: string, targetLabel: string | null, cardOrSkillName: string) => {
      setEffectOverlay({ kind, sourceLabel, targetLabel, cardOrSkillName });
    },
    []
  );

  const handlePlayCardImmediate = (cardId: string, targetPlayerId?: string) => {
    if (!state || !human) return;
    if (human.status !== "Alive") return;
    if (isGameOver(state)) return;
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

  const handlePlayCard = (card: CardInstance) => {
    if (cardNeedsTarget(card)) {
      setPendingAction({ type: "card", cardId: card.instanceId });
    } else {
      handlePlayCardImmediate(card.instanceId);
    }
  };

  const handleUseSkillImmediate = (
    skillTemplateId: string,
    targetPlayerId?: string
  ) => {
    if (!state || !human) return;
    if (human.status !== "Alive") return;
    if (isGameOver(state)) return;
    const next = cloneState(state);
    const ok = useSkillForPlayer(
      next,
      HUMAN_PLAYER_ID,
      skillTemplateId,
      targetPlayerId
    );
    if (ok) {
      const tmpl = getSkillTemplateById(skillTemplateId);
      const title = tmpl?.name ?? "Skill";
      appendLog(`You used ${title}.`);
      const skillInst = getPlayer(next, HUMAN_PLAYER_ID)?.role.skills.find(
        (s) => s.templateId === skillTemplateId
      );
      const kind = skillInst
        ? inferEffectKindFromSkill(skillInst)
        : "damage";
      const targetP = targetPlayerId ? next.players.find((p) => p.playerId === targetPlayerId) : null;
      showEffectOverlay(kind, HUMAN_PLAYER_ID, targetP?.playerId ?? null, title);
      setState(next);
    }
  };

  const handleUseSkill = (skill: SkillInstance) => {
    const tmpl = getSkillTemplateById(skill.templateId);
    if (!tmpl) return;
    const needsTarget =
      tmpl.targetType === "SingleOther" || tmpl.targetType === "MultipleOthers";
    if (needsTarget) {
      setPendingAction({ type: "skill", skillTemplateId: skill.templateId });
    } else {
      handleUseSkillImmediate(skill.templateId);
    }
  };

  const processNextBotAction = useCallback(
    (initialQueue?: BotActionItem[]) => {
      const currentState = stateRef.current;
      if (!currentState) return;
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
        } else {
          onGameEnd();
          setUser(getUserState());
          const winners = computeWinners(next);
          const humanWon = winners.includes(HUMAN_PLAYER_ID);
          appendLog(
            next.gameMode === "team"
              ? humanWon
                ? "Game over. Your team wins!"
                : "Game over. Enemy team wins!"
              : humanWon
                ? "Game over. You win!"
                : "Game over. You lose."
          );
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
        } else {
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
        const aliveIds = new Set(
          currentState.players.filter((p) => p.status === "Alive").map((p) => p.playerId)
        );
        const filteredRest = rest.filter((a) => aliveIds.has(a.botId));
        setBotActionQueue(filteredRest);
        setTimeout(() => processNextBotAction(filteredRest), 0);
        return;
      }
      const next = cloneState(currentState);
      const targetIsBot =
        action.targetPlayerId &&
        action.targetPlayerId !== HUMAN_PLAYER_ID;
      if (targetIsBot && action.targetPlayerId) {
        const defendResult = tryBotDefend(next, action.targetPlayerId);
        if (defendResult.defended) {
          if (defendResult.usedCardName) {
            appendLog(
              `${action.targetPlayerId} used defensive card [${defendResult.usedCardName}].`
            );
          }
          if (defendResult.usedSkillName) {
            appendLog(
              `${action.targetPlayerId} used defensive skill [${defendResult.usedSkillName}].`
            );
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
        appendLog(
          `${action.botId} played [${cardName}] (${summary}) → target: ${targetLabel}`
        );
        const kind = cardInst ? inferEffectKindFromCard(cardInst) : "damage";
        showEffectOverlay(kind, action.botId, action.targetPlayerId, cardName);
        applySingleBotCard(next, action.botId, action.cardInstanceId, action.targetPlayerId);
      } else {
        const skillName = getSkillTemplateById(action.skillTemplateId)?.name ?? "Skill";
        const summary = getSkillEffectSummary(action.skillTemplateId);
        const targetLabel = action.targetPlayerId ?? "self";
        appendLog(
          `${action.botId} used [${skillName}] (${summary}) → target: ${targetLabel}`
        );
        showEffectOverlay("damage", action.botId, action.targetPlayerId, skillName);
        applySingleBotSkill(next, action.botId, action.skillTemplateId, action.targetPlayerId);
      }
      const aliveIds = new Set(
        next.players.filter((p) => p.status === "Alive").map((p) => p.playerId)
      );
      const filteredRest = rest.filter((a) => aliveIds.has(a.botId));
      setState(next);
      setBotActionQueue(filteredRest);
      setTimeout(() => processNextBotAction(filteredRest), 600);
  }, [botActionQueue, showEffectOverlay, appendLog]);

  const handleSkipDefense = useCallback(() => {
    if (!pendingBotAttack || !state) return;
    const next = cloneState(state);
    const name = pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "Attack";
    if (pendingBotAttack.card) {
      applySingleBotCard(
        next,
        pendingBotAttack.botId,
        pendingBotAttack.card.cardInstanceId,
        pendingBotAttack.targetPlayerId
      );
    } else if (pendingBotAttack.skill) {
      applySingleBotSkill(
        next,
        pendingBotAttack.botId,
        pendingBotAttack.skill.skillTemplateId,
        pendingBotAttack.targetPlayerId
      );
    }
    appendLog(
      `${pendingBotAttack.botId} attacked you with [${name}] (${pendingBotAttack.effectSummary}) → you took the hit.`
    );
    showEffectOverlay("damage", pendingBotAttack.botId, HUMAN_PLAYER_ID, name);
    setState(next);
    setPendingBotAttack(null);
    setTimeout(() => processNextBotAction(), 600);
  }, [pendingBotAttack, state, processNextBotAction, showEffectOverlay]);

  const handleEndTurn = () => {
    if (!state || isGameOver(state)) return;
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
    } else {
      onGameEnd();
      setUser(getUserState());
      const winners = computeWinners(next);
      const humanWon = winners.includes(HUMAN_PLAYER_ID);
      appendLog(
        next.gameMode === "team"
          ? humanWon ? "Game over. Your team wins!" : "Game over. Enemy team wins!"
          : humanWon ? "Game over. You win!" : "Game over. You lose."
      );
    }
    setState(next);
    setBotActionQueue([]);
    setShowRound3AwakeningPrompt(false);
  };

  const handleAllocateSkillPoint = (skillTemplateId: string) => {
    if (!state) return;
    const next = cloneState(state);
    const ok = allocateSkillPoint(next, HUMAN_PLAYER_ID, skillTemplateId);
    if (ok) setState(next);
  };

  const handleFinishSkillUpgrade = () => {
    if (!state) return;
    const next = cloneState(state);
    advanceToActionPhase(next);
    setState(next);
    const botActions = shuffle([...getBotActionsForTurn(next, HUMAN_PLAYER_ID)]);
    setBotActionQueue(botActions);
    appendLog("Action phase — everyone acts at the same time. Your turn.");
  };

  const startGame = useCallback(
    (mode: GameMode, roleId: string) => {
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
    },
    []
  );

  const handleRestart = () => {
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

  const inDefensePhase = pendingBotAttack != null;
  const inSkillUpgradePhase = state?.currentPhase === "SkillUpgrade";
  const humanDefensiveCards =
    human?.handCards.filter((c) => isCardDefensive(c.templateId)) ?? [];
  const humanDefensiveSkills =
    human?.role.skills.filter((s) => isSkillDefensive(s.templateId)) ?? [];

  const helpButton = (
    <button
      onClick={() => setHelpOpen((v) => !v)}
      style={{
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
      }}
    >
      ?
    </button>
  );

  if (screen === "login") {
    return (
      <div
        style={{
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
        }}
      >
        <h1 style={{ fontSize: "28px", fontWeight: 800, color: "#f97316", marginBottom: "8px" }}>
          星环竞技场
        </h1>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }}>请登录后开始游戏</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "260px" }}>
          <button
            onClick={() => {}}
            style={{
              padding: "14px 20px",
              borderRadius: "10px",
              border: "2px solid #475569",
              background: "#1e293b",
              color: "#94a3b8",
              fontSize: "15px",
              cursor: "pointer",
            }}
          >
            📱 手机号登录
          </button>
          <button
            onClick={() => {}}
            style={{
              padding: "14px 20px",
              borderRadius: "10px",
              border: "2px solid #475569",
              background: "#1e293b",
              color: "#94a3b8",
              fontSize: "15px",
              cursor: "pointer",
            }}
          >
            ✉️ 邮箱登录
          </button>
          <button
            onClick={() => {}}
            style={{
              padding: "14px 20px",
              borderRadius: "10px",
              border: "2px solid #07c160",
              background: "#1e293b",
              color: "#e5e7eb",
              fontSize: "15px",
              cursor: "pointer",
            }}
          >
            微信登录
          </button>
          <button
            onClick={() => {
              setUserState({ isLoggedIn: true });
              setUser(getUserState());
              setScreen("start");
            }}
            style={{
              padding: "14px 20px",
              borderRadius: "10px",
              border: "none",
              background: "#f97316",
              color: "#fff",
              fontSize: "15px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            快速体验（游客）
          </button>
        </div>
      </div>
    );
  }

  if (screen === "start") {
    return (
      <div
        style={{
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
        }}
      >
        {helpButton}
        {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
        <div style={{ position: "absolute", top: "12px", right: "60px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "14px", color: "#94a3b8" }}>金币：{user.currency}</span>
          <button
            onClick={() => setRechargeOpen(true)}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #f97316",
              background: "transparent",
              color: "#f97316",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            充值
          </button>
        </div>
        <h1
          style={{
            fontSize: "32px",
            fontWeight: 800,
            color: "#f97316",
            textShadow: "0 0 24px rgba(249,115,22,0.5)",
            marginBottom: "8px",
          }}
        >
          星环竞技场
        </h1>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }}>
          选择对战模式，然后挑选你的英雄
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "280px" }}>
          <button
            onClick={() => {
              setGameMode("personal");
              setScreen("characterSelect");
            }}
            style={{
              padding: "16px 24px",
              borderRadius: "12px",
              border: "2px solid #38bdf8",
              background: "#0f172a",
              color: "#e5e7eb",
              fontSize: "18px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            个人对决 (Personal Duel)
          </button>
          <button
            onClick={() => {
              setGameMode("team");
              setScreen("characterSelect");
            }}
            style={{
              padding: "16px 24px",
              borderRadius: "12px",
              border: "2px solid #22c55e",
              background: "#0f172a",
              color: "#e5e7eb",
              fontSize: "18px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            团队对决 (Team Duel)
          </button>
        </div>
        <p style={{ fontSize: "12px", color: "#64748b", marginTop: "16px" }}>
          个人：4 人混战，最后存活者胜。团队：4v4，消灭对方全队即胜。
        </p>
        {rechargeOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1100,
              background: "rgba(0,0,0,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "24px",
            }}
          >
            <div
              style={{
                background: "#1e293b",
                borderRadius: "12px",
                padding: "24px",
                maxWidth: "360px",
                border: "2px solid #f97316",
              }}
            >
              <h3 style={{ margin: "0 0 16px 0", fontSize: "18px" }}>选择充值金额</h3>
              <p style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "16px" }}>1元=10金币</p>
              <div style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
                {[
                  { yuan: 1, coins: 10 },
                  { yuan: 6, coins: 60 },
                  { yuan: 128, coins: 1280 },
                ].map((o) => (
                  <button
                    key={o.yuan}
                    onClick={() => setRechargeAmount(o)}
                    style={{
                      padding: "12px 20px",
                      borderRadius: "8px",
                      border: `2px solid ${rechargeAmount?.yuan === o.yuan ? "#22c55e" : "#f97316"}`,
                      background: rechargeAmount?.yuan === o.yuan ? "#1e3a2f" : "#334155",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    {o.yuan}元（{o.coins}金币）
                  </button>
                ))}
              </div>
              {rechargeAmount && (
                <>
                  <div
                    style={{
                      width: "160px",
                      height: "160px",
                      background: "#0f172a",
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748b",
                      fontSize: "12px",
                      marginBottom: "12px",
                    }}
                  >
                    支付二维码
                    <span style={{ marginTop: "4px", color: "#f97316" }}>{rechargeAmount.yuan}元</span>
                  </div>
                  <button
                    onClick={() => {
                      addCurrency(rechargeAmount.coins);
                      setUser(getUserState());
                      setRechargeOpen(false);
                      setRechargeAmount(null);
                    }}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#22c55e",
                      color: "#fff",
                      fontWeight: 600,
                      cursor: "pointer",
                      marginBottom: "12px",
                    }}
                  >
                    模拟支付成功
                  </button>
                </>
              )}
              <button
                onClick={() => { setRechargeOpen(false); setRechargeAmount(null); }}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "1px solid #475569",
                  background: "transparent",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === "characterSelect" && gameMode) {
    const previewRole = previewRoleId
      ? ROLE_TEMPLATES.find((r) => r.id === previewRoleId)
      : null;
    const freeTokens = getFreeUnlockTokens();
    return (
      <div
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "24px",
          background: "#0f172a",
          color: "#e5e7eb",
          minHeight: "100vh",
          boxSizing: "border-box",
        }}
      >
        {helpButton}
        {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
        <div style={{ position: "absolute", top: "12px", right: "60px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "14px", color: "#94a3b8" }}>金币：{user.currency}</span>
          <button
            onClick={() => setRechargeOpen(true)}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #f97316",
              background: "transparent",
              color: "#f97316",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            充值
          </button>
        </div>
        <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>
          {gameMode === "team" ? "团队对决 · 选择角色" : "个人对决 · 选择角色"}
        </h2>
        <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "16px" }}>
          已解锁角色可进入游戏；未解锁可查看技能，需 1280 金币或 50 局游戏解锁
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          {ROLE_TEMPLATES.map((role) => {
            const unlocked = isRoleUnlocked(role.id);
            return (
              <div key={role.id} style={{ position: "relative" }}>
                <button
                  onClick={() => {
                    if (!unlocked) {
                      setSelectedRoleId(role.id);
                      setPreviewRoleId(role.id);
                      return;
                    }
                    if (previewRoleId === role.id) {
                      startGame(gameMode, role.id);
                    } else {
                      setSelectedRoleId(role.id);
                      setPreviewRoleId(role.id);
                    }
                  }}
                  style={{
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
                  }}
                >
                  {!unlocked && (
                    <span style={{ position: "absolute", top: "4px", right: "8px", fontSize: "14px" }}>🔒</span>
                  )}
                  <div style={{ fontWeight: 700 }}>{role.name}</div>
                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                    HP {role.maxHp} · {role.skills.length} 技能
                  </div>
                </button>
              </div>
            );
          })}
        </div>
        {previewRole && (
          <CharacterDetailPanel
            role={previewRole}
            unlocked={isRoleUnlocked(previewRole.id)}
            freeUnlockTokens={freeTokens}
            currency={user.currency}
            onLock={() => selectedRoleId && startGame(gameMode, selectedRoleId)}
            onUnlockWithCurrency={() => {
              if (!selectedRoleId) return;
              const ok = unlockRoleWithCurrency(selectedRoleId);
              if (ok) setUser(getUserState());
            }}
            onUnlockWithGames={() => {
              if (!selectedRoleId) return;
              const ok = unlockRoleWithGames(selectedRoleId);
              if (ok) setUser(getUserState());
            }}
            onBack={() => setPreviewRoleId(null)}
          />
        )}
        {!previewRole && (
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              onClick={() => {
                setPreviewRoleId(null);
                setSelectedRoleId(null);
                setScreen("start");
              }}
              style={{
                padding: "10px 20px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "transparent",
                color: "#e5e7eb",
                cursor: "pointer",
              }}
            >
              返回
            </button>
          </div>
        )}
        {rechargeOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1100,
              background: "rgba(0,0,0,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "24px",
            }}
          >
            <div
              style={{
                background: "#1e293b",
                borderRadius: "12px",
                padding: "24px",
                maxWidth: "360px",
                border: "2px solid #f97316",
              }}
            >
              <h3 style={{ margin: "0 0 16px 0", fontSize: "18px" }}>选择充值金额</h3>
              <p style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "16px" }}>1元=10金币</p>
              <div style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
                {[
                  { yuan: 1, coins: 10 },
                  { yuan: 6, coins: 60 },
                  { yuan: 128, coins: 1280 },
                ].map((o) => (
                  <button
                    key={o.yuan}
                    onClick={() => setRechargeAmount(o)}
                    style={{
                      padding: "12px 20px",
                      borderRadius: "8px",
                      border: `2px solid ${rechargeAmount?.yuan === o.yuan ? "#22c55e" : "#f97316"}`,
                      background: rechargeAmount?.yuan === o.yuan ? "#1e3a2f" : "#334155",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    {o.yuan}元（{o.coins}金币）
                  </button>
                ))}
              </div>
              {rechargeAmount && (
                <>
                  <div
                    style={{
                      width: "160px",
                      height: "160px",
                      background: "#0f172a",
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748b",
                      fontSize: "12px",
                      marginBottom: "12px",
                    }}
                  >
                    支付二维码
                    <span style={{ marginTop: "4px", color: "#f97316" }}>{rechargeAmount.yuan}元</span>
                  </div>
                  <button
                    onClick={() => {
                      addCurrency(rechargeAmount.coins);
                      setUser(getUserState());
                      setRechargeOpen(false);
                      setRechargeAmount(null);
                    }}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#22c55e",
                      color: "#fff",
                      fontWeight: 600,
                      cursor: "pointer",
                      marginBottom: "12px",
                    }}
                  >
                    模拟支付成功
                  </button>
                </>
              )}
              <button
                onClick={() => { setRechargeOpen(false); setRechargeAmount(null); }}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "1px solid #475569",
                  background: "transparent",
                  color: "#94a3b8",
                  cursor: "pointer",
                }}
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!state) return null;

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

  return (
    <div
      style={{
        fontFamily: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
        padding: 0,
        background: `linear-gradient(180deg, ${theme.bg} 0%, ${theme.bgLight} 30%, ${theme.surface} 100%)`,
        color: theme.text,
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      {helpButton}
      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
      {effectOverlay && (
        <EffectOverlay
          kind={effectOverlay.kind}
          sourceLabel={effectOverlay.sourceLabel}
          targetLabel={effectOverlay.targetLabel}
          cardOrSkillName={effectOverlay.cardOrSkillName}
          onComplete={() => setEffectOverlay(null)}
        />
      )}

      {showRound3AwakeningPrompt && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            background: "rgba(0,0,0,0.9)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
          }}
        >
          <div
            style={{
              textAlign: "center",
              maxWidth: "360px",
            }}
          >
            <div
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: theme.borderGold,
                marginBottom: "24px",
                textShadow: "0 0 20px rgba(184,134,11,0.5)",
              }}
            >
              第3回合觉醒角色
            </div>
            <p style={{ fontSize: "16px", color: theme.textMuted, marginBottom: "32px", lineHeight: 1.5 }}>
              技能等级上限提升至10，全员最大血量+5、护盾+5
            </p>
            <button
              onClick={confirmRound3Awakening}
              style={{
                padding: "14px 32px",
                borderRadius: "12px",
                border: "none",
                background: theme.borderGold,
                color: theme.bg,
                fontWeight: 700,
                fontSize: "18px",
                cursor: "pointer",
                boxShadow: "0 4px 16px rgba(184,134,11,0.4)",
              }}
            >
              开始
            </button>
          </div>
        </div>
      )}

      {inDefensePhase && pendingBotAttack && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
          }}
        >
          <div
            style={{
              background: theme.surface,
              border: `2px solid ${theme.borderGold}`,
              borderRadius: "12px",
              padding: "20px",
              maxWidth: "400px",
            }}
          >
            <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "8px", color: theme.borderGold }}>
              你正在被攻击
            </div>
            <div style={{ fontSize: "14px", color: theme.text, marginBottom: "12px" }}>
              {pendingBotAttack.botId} 对你使用了 [{pendingBotAttack.card?.cardName ?? pendingBotAttack.skill?.skillName ?? "未知"}]：{pendingBotAttack.effectSummary}
            </div>
            <div style={{ fontSize: "13px", color: theme.textMuted, marginBottom: "16px" }}>
              使用防御牌或防御技能格挡，或点击「承受」接受伤害。
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
              {humanDefensiveCards.map((c) => (
                <button
                  key={c.instanceId}
                  onClick={() => {
                    if (!state || !human) return;
                    const next = cloneState(state);
                    const ok = playCardForPlayer(next, HUMAN_PLAYER_ID, c.instanceId);
                    if (ok) {
                      const tmpl = CARD_TEMPLATES.find((t) => t.id === c.templateId);
                      const defenseName = tmpl?.name ?? "防御牌";
                      const attacker = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                      const attackerRoleName = attacker ? roleName(attacker) : pendingBotAttack!.botId;
                      const attackName = pendingBotAttack!.card?.cardName ?? pendingBotAttack!.skill?.skillName ?? "攻击";
                      appendLog(
                        `玩家${roleName(human)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`
                      );
                      showEffectOverlay(inferEffectKindFromCard(c), HUMAN_PLAYER_ID, null, tmpl?.name ?? "Defense");
                      setState(next);
                      setPendingBotAttack(null);
                      setTimeout(() => processNextBotAction(), 600);
                    }
                  }}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${theme.accentBlue}`,
                    background: theme.surfaceCard,
                    color: theme.text,
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  {cardTitle(c, state)}
                </button>
              ))}
              {humanDefensiveSkills.map((s) => {
                const tmpl = getSkillTemplateById(s.templateId);
                if (!tmpl || s.currentCooldown > 0) return null;
                return (
                  <button
                    key={s.templateId}
                    onClick={() => {
                      if (!state || !human) return;
                      const next = cloneState(state);
                      const ok = useSkillForPlayer(next, HUMAN_PLAYER_ID, s.templateId);
                      if (ok) {
                        const defenseName = tmpl.name;
                        const attacker = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                        const attackerRoleName = attacker ? roleName(attacker) : pendingBotAttack!.botId;
                        const attackName = pendingBotAttack!.card?.cardName ?? pendingBotAttack!.skill?.skillName ?? "攻击";
                        appendLog(
                          `玩家${roleName(human)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`
                        );
                        showEffectOverlay(inferEffectKindFromSkill(s), HUMAN_PLAYER_ID, null, tmpl.name);
                        setState(next);
                        setPendingBotAttack(null);
                        setTimeout(() => processNextBotAction(), 600);
                      }
                    }}
                    style={{
                      padding: "6px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${theme.accentBlue}`,
                      background: theme.surfaceCard,
                      color: theme.text,
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    {tmpl.name}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleSkipDefense}
              style={{
                padding: "10px 20px",
                borderRadius: "8px",
                border: "none",
                background: theme.accentRed,
                color: theme.text,
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              承受伤害
            </button>
          </div>
        </div>
      )}

      {inSkillUpgradePhase && human && human.status !== "Alive" && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px",
            background: theme.surface,
            borderRadius: "8px",
            border: `1px solid ${theme.border}`,
          }}
        >
          <div style={{ fontSize: "14px", color: theme.textMuted, marginBottom: "8px" }}>
            已阵亡，无法使用手牌与技能。
          </div>
          <button
            onClick={handleFinishSkillUpgrade}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: theme.border,
              color: theme.text,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            进入行动阶段
          </button>
        </div>
      )}

      {inSkillUpgradePhase && human && human.status === "Alive" && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px",
            background: theme.surface,
            borderRadius: "10px",
            border: `2px solid ${theme.borderGold}`,
          }}
        >
          <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "8px", color: theme.borderGold }}>
            技能升级阶段 · 剩余点数：{human.pendingSkillPoints ?? 0}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
            {human?.role.skills.map((s) => {
              const tmpl = getSkillTemplateById(s.templateId);
              if (!tmpl) return null;
              const skillMaxLevel = state.currentTurn > 3 ? 10 : 3;
              const canUpgrade = (human?.pendingSkillPoints ?? 0) > 0 && s.currentLevel < skillMaxLevel;
              return (
                <button
                  key={s.templateId}
                  onClick={() => canUpgrade && handleAllocateSkillPoint(s.templateId)}
                  disabled={!canUpgrade}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${theme.border}`,
                    background: canUpgrade ? theme.bgLight : theme.surfaceCard,
                    color: theme.text,
                    cursor: canUpgrade ? "pointer" : "not-allowed",
                    fontSize: "12px",
                    textAlign: "left",
                    maxWidth: "200px",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{tmpl.name} Lv.{s.currentLevel}/{skillMaxLevel}</div>
                  <div style={{ fontSize: "11px", color: theme.textMuted }}>{tmpl.description}</div>
                  {canUpgrade && <div style={{ fontSize: "11px", color: theme.accentGreen }}>+1 升级</div>}
                </button>
              );
            })}
          </div>
          <button
            onClick={handleFinishSkillUpgrade}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: theme.accentRed,
              color: theme.text,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            确认并进入行动阶段
          </button>
        </div>
      )}

      {/* 顶部状态栏 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          background: theme.bg,
          borderBottom: `2px solid ${theme.border}`,
          boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
        }}
      >
        <span style={{ fontSize: "18px", fontWeight: 700, color: theme.borderGold }}>
          星环竞技场
          {state.gameMode === "team" && (
            <span style={{ fontSize: "13px", color: theme.accentGreen, marginLeft: "6px" }}>· 团队对决</span>
          )}
        </span>
        <span style={{ fontSize: "14px", color: theme.textMuted }}>
          回合 {state.currentTurn} · 阶段 {state.currentPhase === "Draw" ? "1" : state.currentPhase === "SkillUpgrade" ? "2" : "3"}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "16px",
          padding: "16px",
        }}
      >
        {/* Left: 中央战场 + 手牌 */}
        <div>
          {/* 中央战场（圆桌） */}
          <div
            style={{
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
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                fontSize: "13px",
                color: theme.textMuted,
                textAlign: "center",
                maxWidth: "55%",
              }}
            >
              源能之核
            </div>
            {state.players.map((p, index) => {
              const total = state.players.length || 1;
              const angle = (2 * Math.PI * index) / total - Math.PI / 2;
              const radius = 148;
              const center = 160;
              const x = center + radius * Math.cos(angle);
              const y = center + radius * Math.sin(angle);
              const isHuman = p.playerId === HUMAN_PLAYER_ID;
              const effectForPlayer = effects.find(
                (e) => e.playerId === p.playerId
              );
              const isDamageAction =
                pendingAction &&
                (pendingAction.type === "card"
                  ? isDamageCard(
                      human?.handCards.find((c) => c.instanceId === pendingAction.cardId)
                        ?.templateId ?? ""
                    )
                  : isDamageSkill(pendingAction.skillTemplateId));
              const canTarget =
                p.status === "Alive" &&
                (!pendingAction ||
                  !isDamageAction ||
                  validDamageTargetIds.has(p.playerId));
              const hpPct = Math.max(0, (p.role.currentHp / p.role.maxHp) * 100);
              const shieldPct = Math.min(100, (p.role.shield / (p.role.maxHp + 2)) * 50);
              return (
                <div
                  key={p.playerId}
                  onClick={() => {
                    if (!pendingAction || p.status !== "Alive") return;
                    if (isDamageAction && !validDamageTargetIds.has(p.playerId))
                      return;
                    if (pendingAction.type === "card") {
                      handlePlayCardImmediate(
                        pendingAction.cardId,
                        p.playerId
                      );
                    } else if (pendingAction.type === "skill") {
                      handleUseSkillImmediate(
                        pendingAction.skillTemplateId,
                        p.playerId
                      );
                    }
                    setPendingAction(null);
                  }}
                  style={{
                    position: "absolute",
                    left: `${x}px`,
                    top: `${y}px`,
                    transform: "translate(-50%, -50%)",
                    cursor: canTarget && pendingAction ? "pointer" : "default",
                  }}
                >
                  <div
                    style={{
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
                    }}
                  >
                    {state.gameMode === "team" && p.teamId && (
                      <span
                        style={{
                          position: "absolute",
                          top: "2px",
                          right: "4px",
                          fontSize: "10px",
                          fontWeight: 700,
                          color: p.teamId === "teamA" ? theme.accentBlue : theme.accentGreen,
                          zIndex: 1,
                        }}
                      >
                        {p.teamId === "teamA" ? "A" : "B"}
                      </span>
                    )}
                    <div
                      style={{
                        width: "6px",
                        position: "absolute",
                        left: 0,
                        top: "18px",
                        bottom: "22px",
                        background: theme.bg,
                        borderRadius: "0 2px 2px 0",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: `${hpPct}%`,
                          background:
                            state.gameMode === "team" && p.teamId
                              ? p.teamId === "teamA"
                                ? "#c41e3a"
                                : "#1890ff"
                              : theme.hpBar,
                          minHeight: "4px",
                        }}
                      />
                      {p.role.shield > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            bottom: `${hpPct}%`,
                            left: 0,
                            right: 0,
                            height: `${Math.min(shieldPct, 100 - hpPct)}%`,
                            background: theme.shieldBar,
                            minHeight: "2px",
                          }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        padding: "4px 4px 4px 10px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: "44px",
                      }}
                    >
                      <span style={{ fontSize: "9px", color: theme.textMuted }}>{p.playerId}</span>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          textAlign: "center",
                          lineHeight: 1.25,
                          wordBreak: "break-word",
                          overflowWrap: "break-word",
                          maxWidth: "100%",
                        }}
                      >
                        {roleName(p)}
                      </span>
                    </div>
                    <div
                      style={{
                        padding: "2px 4px",
                        background: theme.bg,
                        borderTop: `1px solid ${theme.border}`,
                        fontSize: "9px",
                        textAlign: "center",
                        color: theme.textMuted,
                      }}
                    >
                      {p.role.currentHp}/{p.role.maxHp}
                      {p.role.shield > 0 && ` · 盾${p.role.shield}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 手牌区 + 操作栏（参考图底部） */}
          <div
            style={{
              border: `2px solid ${theme.border}`,
              borderRadius: "12px",
              padding: "12px",
              background: theme.surface,
              boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "10px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>手牌</span>
              <span style={{ fontSize: "13px", color: theme.textMuted }}>
                {human?.handCards.length ?? 0} / {human?.role.maxHp ?? 0}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              {human && human.handCards.length > 0 ? (
                human.handCards.map((c) => (
                  <button
                    key={c.instanceId}
                    onClick={() => human?.status === "Alive" && handlePlayCard(c)}
                    disabled={human?.status !== "Alive"}
                    style={{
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
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{cardTitle(c, state)}</div>
                    <div style={{ fontSize: "11px", color: theme.textMuted }}>
                      {cardDescription(c)}
                    </div>
                  </button>
                ))
              ) : human?.status !== "Alive" ? (
                <div style={{ fontSize: "12px", color: theme.textMuted }}>
                  已阵亡，无法使用手牌。
                </div>
              ) : (
                <div style={{ fontSize: "12px", color: theme.textMuted }}>
                  手牌为空
                </div>
              )}
            </div>

            <div style={{ marginTop: "12px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                onClick={handleEndTurn}
                disabled={isGameOver(state) || inSkillUpgradePhase || inDefensePhase}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: theme.accentRed,
                  color: theme.text,
                  fontWeight: 600,
                  cursor: isGameOver(state) || inSkillUpgradePhase || inDefensePhase ? "not-allowed" : "pointer",
                  fontSize: "13px",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                }}
              >
                结束回合
              </button>
              <button
                onClick={handleRestart}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: `2px solid ${theme.border}`,
                  background: "transparent",
                  color: theme.text,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                重新开始
              </button>
            </div>

            {/* 技能栏 */}
            {human && (
              <div
                style={{
                  marginTop: "14px",
                  borderTop: `1px solid ${theme.border}`,
                  paddingTop: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>角色技能</span>
                  <span style={{ fontSize: "11px", color: theme.textMuted }}>
                    点击技能后点选目标
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  {human.role.skills.map((s) => {
                    const tmpl = getSkillTemplateById(s.templateId);
                    if (!tmpl) return null;
                    const isOnCd = s.currentCooldown > 0;
                    return (
                      <button
                        key={s.templateId}
                        onClick={() => human?.status === "Alive" && handleUseSkill(s)}
                        disabled={isOnCd || isGameOver(state) || human?.status !== "Alive"}
                        style={{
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
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{tmpl.name}</div>
                        <div style={{ fontSize: "10px", color: theme.textMuted, marginTop: "2px" }}>
                          {tmpl.description}
                        </div>
                        <div style={{ fontSize: "10px", color: theme.textMuted, marginTop: "2px" }}>
                          CD: {s.currentCooldown} / Lv.{s.currentLevel}/{state.currentTurn > 3 ? 10 : 3}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 右侧：战报 */}
        <div
          style={{
            border: `2px solid ${theme.border}`,
            borderRadius: "10px",
            padding: "12px",
            background: theme.surface,
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          }}
        >
          <div style={{ marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>战报</div>
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              fontSize: "12px",
              color: theme.textMuted,
              maxHeight: "320px",
              lineHeight: 1.5,
            }}
          >
            {log.length === 0 ? (
              <div>暂无记录</div>
            ) : (
              log.map((l, idx) => <div key={idx} style={{ marginBottom: "4px" }}>· {l}</div>)
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

