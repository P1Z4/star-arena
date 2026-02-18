import React, { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { GameState, PlayerInGame, CardInstance, SkillInstance } from "../models";
import {
  createGame,
  getRandomBotNames,
  startTurnForHumanControl,
  playCardForPlayer,
  useSkillForPlayer,
  allocateSkillPoint,
  advanceToActionPhase,
  getBotActionsForTurn,
  getValidDamageTargets,
  getValidReviveTargets,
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
  onGameEnd,
  isRoleUnlocked,
  getFreeUnlockTokens,
  unlockRoleWithGames,
  getRankInfo,
  RANK_TIERS,
  reloadFromStorage,
  redeemCode,
  DIVINE_GENERAL_ROLE_ID,
  isDivineGeneralVisible,
  hideDivineGeneral,
} from "./userState";
import { t, getRoleName as getRoleNameI18n, getCardName, getSkillName, getHelpRules, getTierNameTranslated, type Lang } from "./i18n";
import { getLoadingFact, getRandomLoadingFactIndex, getRandomLoadingFactIndexExcept } from "./loadingFacts";

const HUMAN_PLAYER_ID = "P1";
/** 每个 Bot 出牌/技能之间的间隔（毫秒） */
const BOT_ACTION_DELAY_MS = 1000;
/** 玩家阵亡后开启加速时的间隔 */
const BOT_ACTION_FAST_DELAY_MS = 200;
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

function getDisplayName(state: GameState | null, playerId: string | null, lang: Lang): string | null {
  if (!state || !playerId) return null;
  const p = state.players.find((x) => x.playerId === playerId);
  return p ? (p.displayName ?? getRoleNameI18n(p.role.templateId, lang)) : playerId;
}

function cardTitle(card: CardInstance, state: GameState | null | undefined, lang: Lang): string {
  const base = getCardName(card.templateId, lang);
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

function roleName(player: PlayerInGame, lang: Lang): string {
  return player.displayName ?? getRoleNameI18n(player.role.templateId, lang);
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

function isReviveSkill(skillTemplateId: string): boolean {
  const tmpl = getSkillTemplateById(skillTemplateId);
  return (tmpl?.effectScriptId ?? "") === "skill_revive";
}

function isDamageSkill(skillTemplateId: string): boolean {
  const tmpl = getSkillTemplateById(skillTemplateId);
  if (!tmpl) return false;
  return (
    tmpl.effectScriptId === "skill_damage_single" ||
    tmpl.effectScriptId === "skill_damage_all" ||
    tmpl.effectScriptId === "skill_damage_and_heal_self" ||
    tmpl.effectScriptId === "skill_piercing_damage"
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

type AppScreen = "login" | "start" | "duelLobby" | "characterSelect" | "loading" | "game";

function HelpPanel({ onClose, lang }: { onClose: () => void; lang: Lang }) {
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
        <h3 style={{ margin: 0, fontSize: "18px" }}>{t("helpTitle", lang)}</h3>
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
          {t("close", lang)}
        </button>
      </div>
      <div style={{ whiteSpace: "pre-wrap", marginBottom: "24px", lineHeight: 1.6 }}>
        {getHelpRules(lang)}
      </div>
      <h4 style={{ marginBottom: "8px", fontSize: "14px" }}>{t("allCardsTitle", lang)}</h4>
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
            <div style={{ fontWeight: 600, marginBottom: "4px" }}>{getCardName(c.id, lang)}</div>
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
  onLock,
  onUnlockWithGames,
  onBack,
  lang,
}: {
  role: RoleTemplate;
  unlocked: boolean;
  freeUnlockTokens: number;
  onLock: () => void;
  onUnlockWithGames: () => void;
  onBack: () => void;
  lang: Lang;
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
              alt={getRoleNameI18n(role.id, lang)}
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
                  {getRoleNameI18n(role.id, lang).charAt(0)}
                </text>
              </svg>
              <div style={{ fontSize: "9px", padding: "4px", textAlign: "center", color: "#94a3b8", wordBreak: "break-all" }}>
                DEBUG: {portraitSrc}
              </div>
            </div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: "200px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "20px" }}>{getRoleNameI18n(role.id, lang)}</h3>
          <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>{role.description}</p>
          <p style={{ margin: "8px 0 0 0", fontSize: "13px" }}>{t("maxHp", lang)}：{role.maxHp}</p>
        </div>
      </div>
      <div style={{ marginBottom: "16px" }}>
        <h4 style={{ margin: "0 0 8px 0", fontSize: "14px" }}>{t("skillsTitle", lang)}</h4>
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
            <div style={{ fontWeight: 600 }}>{getSkillName(s.id, lang)}</div>
            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
              {t("cdTurns", lang)}：{s.baseCooldown} · {t("maxLevel", lang)} {s.maxLevel}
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
          {t("backToList", lang)}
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
            {t("lockAndEnter", lang)}
          </button>
        ) : (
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
            {t("freeUnlock", lang)}{freeUnlockTokens > 0 ? `(${t("freeUnlockRemain", lang)}${freeUnlockTokens}${t("times", lang)})` : ""}
          </button>
        )}
      </div>
    </div>
  );
}

export const App: React.FC = () => {
  const [user, setUser] = useState(() => getUserState());

  const [screen, setScreen] = useState<AppScreen>(user.isLoggedIn ? "start" : "login");

  // Re-sync from localStorage on mount so rank and unlocked characters persist after refresh
  useEffect(() => {
    const loaded = reloadFromStorage();
    setUser(loaded);
    if (loaded.isLoggedIn) setScreen("start");
  }, []);
  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [previewRoleId, setPreviewRoleId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [gameEndResult, setGameEndResult] = useState<{
    xpChange: number;
    damageDealt: number;
    damageReceived: number;
    kills: number;
    oldRankStr: string;
    newRankStr: string;
  } | null>(null);
  const [showSettlementDetail, setShowSettlementDetail] = useState(false);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingFactIndex, setLoadingFactIndex] = useState(0);
  const [showRechargeUnavailable, setShowRechargeUnavailable] = useState(false);
  const [showRankListModal, setShowRankListModal] = useState(false);
  const [duelOpponent, setDuelOpponent] = useState<{ displayName: string } | null>(null);
  const [duelAddOpponentOpen, setDuelAddOpponentOpen] = useState<null | "bot" | "online">(null);
  const [duelLobbyBotList] = useState<string[]>(() => ["Bot"]);
  const [duelLobbyOnlineList] = useState(() => getRandomBotNames(5));
  const [botInviteFrom, setBotInviteFrom] = useState<{ displayName: string } | null>(null);
  const [showDuelKickedOut, setShowDuelKickedOut] = useState(false);

  const SETTINGS_STORAGE_KEY = "star_arena_settings";
  const defaultSettings = {
    language: "zh" as "zh" | "en",
    backgroundColor: "default" as "default" | "warm" | "blue" | "purple",
    mouseSensitivity: 1,
  };
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return defaultSettings;
      const parsed = JSON.parse(raw);
      return {
        language: parsed.language === "en" ? "en" : "zh",
        backgroundColor: ["default", "warm", "blue", "purple"].includes(parsed.backgroundColor)
          ? parsed.backgroundColor
          : "default",
        mouseSensitivity: Math.min(2, Math.max(0.5, Number(parsed.mouseSensitivity) || 1)),
      };
    } catch {
      return defaultSettings;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  const backgroundGradient = (() => {
    switch (settings.backgroundColor) {
      case "warm":
        return "linear-gradient(180deg, #2c1810 0%, #3d2914 50%, #1e293b 100%)";
      case "blue":
        return "linear-gradient(180deg, #0f172a 0%, #1e3a5f 50%, #1e293b 100%)";
      case "purple":
        return "linear-gradient(180deg, #1a0a2e 0%, #2d1b4e 50%, #1e293b 100%)";
      default:
        return "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)";
    }
  })();

  const [showSettings, setShowSettings] = useState(false);
  const [redeemCodeInput, setRedeemCodeInput] = useState("");
  const [redeemCodeMessage, setRedeemCodeMessage] = useState<"success" | "invalid" | null>(null);

  const lang: Lang = settings.language as Lang;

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

  const validReviveTargetIds = useMemo(
    () =>
      state
        ? new Set(
            getValidReviveTargets(state, HUMAN_PLAYER_ID).map((p) => p.playerId)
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
  const [speedUpWhenDead, setSpeedUpWhenDead] = useState(false);
  const stateRef = useRef<GameState | null>(state);
  stateRef.current = state;
  const skillUpgradeEnteredAtRef = useRef<number | null>(null);
  const skillUpgradeTurnRef = useRef<number | null>(null);
  const [skillUpgradeWaitEndsAt, setSkillUpgradeWaitEndsAt] = useState<number | null>(null);
  const skillUpgradeDeadAdvanceScheduledRef = useRef(false);
  const doAdvanceToActionPhaseRef = useRef<((s: GameState) => void) | null>(null);
  const botDelayMsRef = useRef(BOT_ACTION_DELAY_MS);
  botDelayMsRef.current =
    human?.status !== "Alive" && speedUpWhenDead ? BOT_ACTION_FAST_DELAY_MS : BOT_ACTION_DELAY_MS;

  /** Bot 思考延迟（毫秒）：Duel Arena 1v1 为 0.5–1.5s；否则按玩家段位。Godly 0.28s；Black Dirt 1.4–2.4s；Wood/Stone/Iron 0.4–1.9s；Diamond/Bedrock 0.4–0.9s。 */
  const getBotThinkingDelayMs = useCallback(() => {
    const s = stateRef.current;
    const mode = s?.gameMode;
    if (!mode) return 900;
    // Duel Arena (1v1): 0.5–1.5 s thinking period
    if (mode === "personal" && s?.players?.length === 2) {
      return Math.floor(500 + Math.random() * 1000);
    }
    const rank = getRankInfo(mode);
    if (rank.isGodly) return 280;
    const n = rank.tierName;
    if (n === "Black Dirt") return Math.floor(1400 + Math.random() * 1000);
    if (["Plank Wood", "Hard Stone", "Melted Iron"].includes(n)) return Math.floor(400 + Math.random() * 1500);
    if (["Undefeatable Diamond", "Legendary Bedrock"].includes(n)) return Math.floor(400 + Math.random() * 500);
    return Math.floor(400 + Math.random() * 1500);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || !state || !human || human.status === "Alive" || isGameOver(state)) return;
      const target = e.target as HTMLElement;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT") return;
      e.preventDefault();
      setSpeedUpWhenDead((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, human?.status]);

  useEffect(() => {
    if (state?.currentPhase !== "SkillUpgrade") {
      setSkillUpgradeWaitEndsAt(null);
      skillUpgradeDeadAdvanceScheduledRef.current = false;
      return;
    }
    if (skillUpgradeTurnRef.current !== state.currentTurn) {
      skillUpgradeTurnRef.current = state.currentTurn;
      skillUpgradeEnteredAtRef.current = Date.now();
    }
  }, [state?.currentPhase, state?.currentTurn]);

  useEffect(() => {
    if (state?.currentPhase !== "SkillUpgrade" || !human || human.status === "Alive") {
      skillUpgradeDeadAdvanceScheduledRef.current = false;
      return;
    }
    if (skillUpgradeDeadAdvanceScheduledRef.current) return;
    skillUpgradeDeadAdvanceScheduledRef.current = true;
    const waitMs = 1000 + Math.random() * 5000;
    const timeoutId = setTimeout(() => {
      const current = stateRef.current;
      const doAdvance = doAdvanceToActionPhaseRef.current;
      if (current && doAdvance) doAdvance(current);
      skillUpgradeDeadAdvanceScheduledRef.current = false;
    }, waitMs);
    return () => {
      clearTimeout(timeoutId);
      skillUpgradeDeadAdvanceScheduledRef.current = false;
    };
  }, [state?.currentPhase, human?.status]);

  useEffect(() => {
    if (screen !== "loading") return;
    const startTime = Date.now();
    const totalDurationMs = 5000 + Math.random() * 8000; // 5–13 seconds
    let cancelled = false;
    const tickMs = 60;
    const id = setInterval(() => {
      if (cancelled) return;
      const elapsed = Date.now() - startTime;
      const target = Math.min(100, (elapsed / totalDurationMs) * 100);
      if (target >= 100) {
        setLoadingProgress(100);
        setScreen("game");
        return;
      }
      setLoadingProgress((prev) => {
        const r = Math.random();
        if (r < 0.16) return prev; // 卡顿：暂停不动
        if (r < 0.24 && prev > 6) return Math.max(0, prev - 1); // 偶尔回退一点
        const step = Math.random() < 0.32 ? 2 : 1;
        return Math.min(target, prev + step);
      });
    }, tickMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== "loading") return;
    const id = setInterval(() => setLoadingFactIndex((prev) => getRandomLoadingFactIndexExcept(prev)), 2000);
    return () => clearInterval(id);
  }, [screen]);

  useEffect(() => {
    if (screen !== "start" || botInviteFrom) return;
    const delayMs = 8000 + Math.random() * 17000;
    const id = setTimeout(() => {
      const names = getRandomBotNames(1);
      setBotInviteFrom({ displayName: names[0] ?? "Bot" });
    }, delayMs);
    return () => clearTimeout(id);
  }, [screen, botInviteFrom]);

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
      showEffectOverlay(kind, getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, getDisplayName(next, targetP?.playerId ?? null, lang), title);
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
    const allowDeadRaiseAlly =
      human.status === "Dead" && skillTemplateId === "skill_raise_ally";
    if (human.status !== "Alive" && !allowDeadRaiseAlly) return;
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
      const isRaiseAlly = skillTemplateId === "skill_raise_ally";
      const targetP = targetPlayerId ? next.players.find((p) => p.playerId === targetPlayerId) : null;
      if (isRaiseAlly && targetP) {
        const targetLabel = roleName(targetP, lang);
        appendLog(`You used Raise Ally to revive ${targetLabel} (1 HP, 1 shield)!`);
        showEffectOverlay("heal", getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, getDisplayName(next, targetP.playerId, lang), "Raise Ally");
      } else {
        appendLog(`You used ${title}.`);
        const skillInst = getPlayer(next, HUMAN_PLAYER_ID)?.role.skills.find(
          (s) => s.templateId === skillTemplateId
        );
        const kind = skillInst
          ? inferEffectKindFromSkill(skillInst)
          : "damage";
        showEffectOverlay(kind, getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, getDisplayName(next, targetP?.playerId ?? null, lang), title);
      }
      setState(isRaiseAlly ? { ...next, lastRevive: undefined } : next);
    }
  };

  const handleUseSkill = (skill: SkillInstance) => {
    const tmpl = getSkillTemplateById(skill.templateId);
    if (!tmpl) return;
    const needsDamageTarget =
      tmpl.targetType === "SingleOther" || tmpl.targetType === "MultipleOthers";
    const needsReviveTarget =
      tmpl.targetType === "DeadOnly" && tmpl.effectScriptId === "skill_revive";
    const hasReviveTargets =
      needsReviveTarget && state && validReviveTargetIds.size > 0;
    if (needsDamageTarget || hasReviveTargets) {
      setPendingAction({ type: "skill", skillTemplateId: skill.templateId });
    } else if (!needsReviveTarget) {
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
          const winners = computeWinners(next);
          const humanWon = winners.includes(HUMAN_PLAYER_ID);
          const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
          const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
          const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
          const isDuelArena = next.gameMode === "personal" && (next.players?.length ?? 0) === 2;
          const noRankStr = t("soloNoRank", lang);
          const oldRank = isDuelArena ? null : getRankInfo(next.gameMode);
          const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
          onGameEnd({
            gameMode: next.gameMode,
            humanWon,
            humanDiedFirst,
            humanKills,
            isDuelArena,
          });
          setUser(getUserState());
          const newRank = isDuelArena ? null : getRankInfo(next.gameMode);
          const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
          const xpChange = isDuelArena ? 0 : (humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10)) + 5 * humanKills;
          setGameEndResult({
            xpChange,
            damageDealt: humanPlayer?.totalDamageDealt ?? 0,
            damageReceived: humanPlayer?.totalDamageReceived ?? 0,
            kills: humanPlayer?.kills ?? 0,
            oldRankStr,
            newRankStr,
          });
          appendLog(
            next.gameMode === "team"
              ? humanWon
                ? t("gameOverTeamWin", lang)
                : t("gameOverTeamLose", lang)
              : humanWon
                ? t("gameOverPersonalWin", lang)
                : t("gameOverPersonalLose", lang)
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
        setTimeout(() => processNextBotAction(filteredRest), getBotThinkingDelayMs());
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
        showEffectOverlay(kind, getDisplayName(next, action.botId, lang) ?? action.botId, getDisplayName(next, action.targetPlayerId, lang), cardName);
        applySingleBotCard(next, action.botId, action.cardInstanceId, action.targetPlayerId);
      } else {
        applySingleBotSkill(next, action.botId, action.skillTemplateId, action.targetPlayerId);
        const skillName = getSkillTemplateById(action.skillTemplateId)?.name ?? "Skill";
        const isRaiseAlly = action.skillTemplateId === "skill_raise_ally";
        if (isRaiseAlly && action.targetPlayerId) {
          const bot = next.players.find((p) => p.playerId === action.botId);
          const target = next.players.find((p) => p.playerId === action.targetPlayerId);
          const botLabel = bot ? roleName(bot, lang) : action.botId;
          const targetLabel = target ? roleName(target, lang) : action.targetPlayerId;
          appendLog(
            `${botLabel} used Raise Ally to revive ${targetLabel} (1 HP, 1 shield)!`
          );
          showEffectOverlay("heal", getDisplayName(next, action.botId, lang) ?? action.botId, getDisplayName(next, action.targetPlayerId, lang), "Raise Ally");
          next.lastRevive = undefined;
        } else {
          const summary = getSkillEffectSummary(action.skillTemplateId);
          const targetLabel = action.targetPlayerId ?? "self";
          appendLog(
            `${action.botId} used [${skillName}] (${summary}) → target: ${targetLabel}`
          );
          showEffectOverlay("damage", getDisplayName(next, action.botId, lang) ?? action.botId, getDisplayName(next, action.targetPlayerId, lang), skillName);
        }
      }
      const aliveIds = new Set(
        next.players.filter((p) => p.status === "Alive").map((p) => p.playerId)
      );
      const filteredRest = rest.filter((a) => aliveIds.has(a.botId));
      setState(next);
      setBotActionQueue(filteredRest);
      if (next.lastRevive) {
        const target = next.players.find((p) => p.playerId === next.lastRevive!.targetPlayerId);
        const source = next.players.find((p) => p.playerId === next.lastRevive!.sourcePlayerId);
        const targetLabel = target ? roleName(target, lang) : next.lastRevive!.targetPlayerId;
        const isSelf = next.lastRevive!.sourcePlayerId === next.lastRevive!.targetPlayerId;
        appendLog(
          isSelf
            ? `${targetLabel} revived themselves with Raise Ally (1 HP, 1 shield)!`
            : `${source ? roleName(source, lang) : next.lastRevive!.sourcePlayerId} used Raise Ally to revive ${targetLabel} (1 HP, 1 shield)!`
        );
        showEffectOverlay("heal", getDisplayName(next, next.lastRevive.sourcePlayerId, lang) ?? next.lastRevive.sourcePlayerId, getDisplayName(next, next.lastRevive.targetPlayerId, lang), "Raise Ally");
        setState((prev) => (prev ? { ...prev, lastRevive: undefined } : prev));
      }
      if (isGameOver(next)) {
        const winners = computeWinners(next);
        const humanWon = winners.includes(HUMAN_PLAYER_ID);
        const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
        const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
        const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
        const isDuelArena = next.gameMode === "personal" && (next.players?.length ?? 0) === 2;
        const noRankStr = t("soloNoRank", lang);
        const oldRank = isDuelArena ? null : getRankInfo(next.gameMode);
        const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
        onGameEnd({ gameMode: next.gameMode, humanWon, humanDiedFirst, humanKills, isDuelArena });
        setUser(getUserState());
        const newRank = isDuelArena ? null : getRankInfo(next.gameMode);
        const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
        const xpChange = isDuelArena ? 0 : (humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10)) + 5 * humanKills;
        setGameEndResult({
          xpChange,
          damageDealt: humanPlayer?.totalDamageDealt ?? 0,
          damageReceived: humanPlayer?.totalDamageReceived ?? 0,
          kills: humanPlayer?.kills ?? 0,
          oldRankStr,
          newRankStr,
        });
        appendLog(
            next.gameMode === "team"
          ? humanWon ? t("gameOverTeamWin", lang) : t("gameOverTeamLose", lang)
          : humanWon ? t("gameOverPersonalWin", lang) : t("gameOverPersonalLose", lang)
        );
        setBotActionQueue([]);
        return;
      }
      setTimeout(() => processNextBotAction(filteredRest), getBotThinkingDelayMs());
  }, [botActionQueue, showEffectOverlay, appendLog, getBotThinkingDelayMs]);

  /** 选择承受伤害：只结算对方攻击的伤害，不使用、不消耗己方任何防御牌或防御技能。 */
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
      `${getDisplayName(next, pendingBotAttack.botId, lang) ?? pendingBotAttack.botId} attacked you with [${name}] (${pendingBotAttack.effectSummary}) → you took the hit.`
    );
    showEffectOverlay("damage", getDisplayName(next, pendingBotAttack.botId, lang) ?? pendingBotAttack.botId, getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, name);
    setState(next);
    setPendingBotAttack(null);
    if (next.lastRevive) {
      const target = next.players.find((p) => p.playerId === next.lastRevive!.targetPlayerId);
      const targetLabel = target ? roleName(target, lang) : next.lastRevive!.targetPlayerId;
      appendLog(
        `${targetLabel} revived themselves with Raise Ally (1 HP, 1 shield)!`
      );
      showEffectOverlay("heal", getDisplayName(next, next.lastRevive.sourcePlayerId, lang) ?? next.lastRevive.sourcePlayerId, getDisplayName(next, next.lastRevive.targetPlayerId, lang), "Raise Ally");
      setState((prev) => (prev ? { ...prev, lastRevive: undefined } : prev));
    }
    if (isGameOver(next)) {
      const winners = computeWinners(next);
      const humanWon = winners.includes(HUMAN_PLAYER_ID);
      const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
      const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
      const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
      const isDuelArena = next.gameMode === "personal" && (next.players?.length ?? 0) === 2;
      const noRankStr = t("soloNoRank", lang);
      const oldRank = isDuelArena ? null : getRankInfo(next.gameMode);
      const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
      onGameEnd({ gameMode: next.gameMode, humanWon, humanDiedFirst, humanKills, isDuelArena });
      setUser(getUserState());
      const newRank = isDuelArena ? null : getRankInfo(next.gameMode);
      const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
      const xpChange = isDuelArena ? 0 : (humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10)) + 5 * humanKills;
      setGameEndResult({
        xpChange,
        damageDealt: humanPlayer?.totalDamageDealt ?? 0,
        damageReceived: humanPlayer?.totalDamageReceived ?? 0,
        kills: humanPlayer?.kills ?? 0,
        oldRankStr,
        newRankStr,
      });
      appendLog(
            next.gameMode === "team"
          ? humanWon ? t("gameOverTeamWin", lang) : t("gameOverTeamLose", lang)
          : humanWon ? t("gameOverPersonalWin", lang) : t("gameOverPersonalLose", lang)
      );
      setBotActionQueue([]);
      return;
    }
    setTimeout(() => processNextBotAction(), getBotThinkingDelayMs());
  }, [pendingBotAttack, state, processNextBotAction, showEffectOverlay, appendLog]);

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
      appendLog(t("round4Awakening", lang));
    } else {
      const winners = computeWinners(next);
      const humanWon = winners.includes(HUMAN_PLAYER_ID);
      const humanDiedFirst = (next.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
      const humanPlayer = next.players.find((p) => p.playerId === HUMAN_PLAYER_ID);
      const humanKills = humanPlayer?.kills ?? (humanWon ? (next.gameMode === "team" ? 4 : Math.max(0, (next.players?.length ?? 4) - 1)) : 0);
      const isDuelArena = next.gameMode === "personal" && (next.players?.length ?? 0) === 2;
      const noRankStr = t("soloNoRank", lang);
      const oldRank = isDuelArena ? null : getRankInfo(next.gameMode);
      const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
      onGameEnd({
        gameMode: next.gameMode,
        humanWon,
        humanDiedFirst,
        humanKills,
        isDuelArena,
      });
      setUser(getUserState());
      const newRank = isDuelArena ? null : getRankInfo(next.gameMode);
      const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
      const xpChange = isDuelArena ? 0 : (humanWon ? 10 + 10 * humanKills : (humanDiedFirst ? -20 : -10)) + 5 * humanKills;
      setGameEndResult({
        xpChange,
        damageDealt: humanPlayer?.totalDamageDealt ?? 0,
        damageReceived: humanPlayer?.totalDamageReceived ?? 0,
        kills: humanPlayer?.kills ?? 0,
        oldRankStr,
        newRankStr,
      });
      appendLog(
            next.gameMode === "team"
          ? humanWon ? t("gameOverTeamWin", lang) : t("gameOverTeamLose", lang)
          : humanWon ? t("gameOverPersonalWin", lang) : t("gameOverPersonalLose", lang)
      );
    }
    setState(next);
    setBotActionQueue([]);
    setShowRound3AwakeningPrompt(false);
    if (next.lastRevive) {
      const target = next.players.find((p) => p.playerId === next.lastRevive!.targetPlayerId);
      const source = next.players.find((p) => p.playerId === next.lastRevive!.sourcePlayerId);
      const targetLabel = target ? roleName(target, lang) : next.lastRevive!.targetPlayerId;
      const isSelf = next.lastRevive!.sourcePlayerId === next.lastRevive!.targetPlayerId;
      appendLog(
        isSelf
          ? `${targetLabel} revived themselves with Raise Ally (1 HP, 1 shield)!`
          : `${source ? roleName(source, lang) : next.lastRevive!.sourcePlayerId} used Raise Ally to revive ${targetLabel} (1 HP, 1 shield)!`
      );
      showEffectOverlay("heal", getDisplayName(next, next.lastRevive.sourcePlayerId, lang) ?? next.lastRevive.sourcePlayerId, getDisplayName(next, next.lastRevive.targetPlayerId, lang), "Raise Ally");
      setState((prev) => (prev ? { ...prev, lastRevive: undefined } : prev));
    }
  };

  const handleAllocateSkillPoint = (skillTemplateId: string) => {
    if (!state) return;
    const next = cloneState(state);
    const ok = allocateSkillPoint(next, HUMAN_PLAYER_ID, skillTemplateId);
    if (ok) setState(next);
  };

  const doAdvanceToActionPhase = useCallback(
    (gameState: GameState) => {
      const next = cloneState(gameState);
      advanceToActionPhase(next);
      setState(next);
      const botActions = shuffle([...getBotActionsForTurn(next, HUMAN_PLAYER_ID)]);
      setBotActionQueue(botActions);
      appendLog(t("botActing", lang));
      setTimeout(() => processNextBotAction(botActions), getBotThinkingDelayMs());
    },
    [appendLog, lang]
  );
  doAdvanceToActionPhaseRef.current = doAdvanceToActionPhase;

  const handleFinishSkillUpgrade = () => {
    if (!state) return;
    if (skillUpgradeWaitEndsAt != null) return;
    const enteredAt = skillUpgradeEnteredAtRef.current ?? Date.now();
    const elapsedMs = Date.now() - enteredAt;
    const MIN_PHASE_SEC = 5;
    if (elapsedMs < MIN_PHASE_SEC * 1000) {
      const waitMinMs = 1000;
      const waitMaxMs = 6000;
      const waitMs = waitMinMs + Math.random() * (waitMaxMs - waitMinMs);
      const endsAt = Date.now() + waitMs;
      setSkillUpgradeWaitEndsAt(endsAt);
      setTimeout(() => {
        const current = stateRef.current;
        const doAdvance = doAdvanceToActionPhaseRef.current;
        if (current && doAdvance) doAdvance(current);
        setSkillUpgradeWaitEndsAt(null);
      }, waitMs);
      return;
    }
    doAdvanceToActionPhase(state);
  };

  const startGame = useCallback(
    (mode: GameMode, roleId: string, opponentDisplayName?: string) => {
      const is1v1 = Boolean(opponentDisplayName);
      const s = createGame({
        gameMode: mode,
        playerCount: is1v1 ? 2 : mode === "personal" ? 4 : 8,
        humanRoleId: roleId,
        humanDisplayName: getUserState().username?.trim() || "Player 1",
        opponentDisplayName,
      });
      startTurnForHumanControl(s, HUMAN_PLAYER_ID);
      setState(cloneState(s));
      setLog([]);
      setPendingAction(null);
      setPendingBotAttack(null);
      setBotActionQueue([]);
      setEffectOverlay(null);
      setSpeedUpWhenDead(false);
      setLoadingProgress(0);
      setLoadingFactIndex(getRandomLoadingFactIndex());
      setScreen("loading");
      if (opponentDisplayName) setDuelOpponent(null);
    },
    []
  );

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
    setSpeedUpWhenDead(false);
  };

  /** Called when user confirms restart in the modal. Dead → same as exit (handleExitWhileDead). Alive (incl. after revive) → -20 XP and show settlement. */
  const handleRestartConfirm = () => {
    setShowRestartConfirm(false);
    if (state && human && human.status !== "Alive" && !isGameOver(state)) {
      handleExitWhileDead();
      return;
    }
    if (state && !isGameOver(state)) {
      const isDuelArena = state.gameMode === "personal" && (state.players?.length ?? 0) === 2;
      const noRankStr = t("soloNoRank", lang);
      const oldRank = isDuelArena ? null : getRankInfo(state.gameMode);
      const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
      onGameEnd({
        gameMode: state.gameMode,
        humanWon: false,
        humanDiedFirst: false,
        humanKills: 0,
        quitMidGame: true,
        isDuelArena,
      });
      setUser(getUserState());
      const newRank = isDuelArena ? null : getRankInfo(state.gameMode);
      const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
      setGameEndResult({
        xpChange: isDuelArena ? 0 : -20,
        damageDealt: human?.totalDamageDealt ?? 0,
        damageReceived: human?.totalDamageReceived ?? 0,
        kills: human?.kills ?? 0,
        oldRankStr,
        newRankStr,
      });
      setShowSettlementDetail(true);
      setScreen("start");
      setState(null);
      setLog([]);
      setPendingAction(null);
      setEffects([]);
      setPendingBotAttack(null);
      setBotActionQueue([]);
      setEffectOverlay(null);
      setShowRound3AwakeningPrompt(false);
      setSpeedUpWhenDead(false);
      return;
    }
    handleRestart();
  };

  const handleExitWhileDead = () => {
    if (!state || !human || human.status === "Alive" || isGameOver(state)) return;
    const humanDiedFirst = (state.deathOrder ?? [])[0] === HUMAN_PLAYER_ID;
    const kills = human.kills ?? 0;
    const isDuelArena = state.gameMode === "personal" && (state.players?.length ?? 0) === 2;
    const noRankStr = t("soloNoRank", lang);
    const xpChange = isDuelArena ? 0 : (humanDiedFirst ? -20 : -10) + 5 * kills;
    const oldRank = isDuelArena ? null : getRankInfo(state.gameMode);
    const oldRankStr = isDuelArena ? noRankStr : (oldRank!.isGodly ? `${getTierNameTranslated(oldRank!.tierName, lang)} ${t("wins", lang)}${oldRank!.godlyWins}` : `${getTierNameTranslated(oldRank!.tierName, lang)} Lv.${oldRank!.level}`);
    onGameEnd({
      gameMode: state.gameMode,
      humanWon: false,
      humanDiedFirst,
      humanKills: kills,
      isDuelArena,
    });
    setUser(getUserState());
    const newRank = isDuelArena ? null : getRankInfo(state.gameMode);
    const newRankStr = isDuelArena ? noRankStr : (newRank!.isGodly ? `${getTierNameTranslated(newRank!.tierName, lang)} ${t("wins", lang)}${newRank!.godlyWins}` : `${getTierNameTranslated(newRank!.tierName, lang)} Lv.${newRank!.level}`);
    setGameEndResult({
      xpChange,
      damageDealt: human.totalDamageDealt ?? 0,
      damageReceived: human.totalDamageReceived ?? 0,
      kills: human.kills ?? 0,
      oldRankStr,
      newRankStr,
    });
    setShowSettlementDetail(true);
    // Keep game state so 对局结算 (settlement) shows on top; clearing happens when user clicks 确认
  };

  const inDefensePhase = pendingBotAttack != null;
  const inSkillUpgradePhase = state?.currentPhase === "SkillUpgrade";
  const humanDefensiveCards =
    human?.handCards.filter((c) => isCardDefensive(c.templateId)) ?? [];
  const humanDefensiveSkills =
    human?.role.skills.filter((s) => isSkillDefensive(s.templateId)) ?? [];

  /** 右上角：充值（可选）、帮助、设置（最右） */
  const topRightBar = (showRecharge: boolean) => (
    <div
      style={{
        position: "fixed",
        top: "12px",
        right: "12px",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: "8px",
        zIndex: 1001,
      }}
    >
      {showRecharge && (
        <button
          onClick={() => setShowRechargeUnavailable(true)}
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
            {t("recharge", lang)}
        </button>
      )}
      <button
        onClick={() => setHelpOpen((v) => !v)}
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "9999px",
          border: "2px solid #64748b",
          background: "#1e293b",
          color: "#e5e7eb",
          fontSize: "18px",
          cursor: "pointer",
        }}
      >
        ?
      </button>
      <button
        onClick={() => setShowSettings(true)}
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "9999px",
          border: "2px solid #64748b",
          background: "#1e293b",
          color: "#e5e7eb",
          fontSize: "18px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        title={t("settings", lang)}
      >
        ⚙️
      </button>
    </div>
  );

  const settingsModal = showSettings && (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        background: "rgba(0,0,0,0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
      onClick={() => setShowSettings(false)}
    >
      <div
        style={{
          background: "#1e293b",
          borderRadius: "16px",
          padding: "24px",
          maxWidth: "360px",
          width: "100%",
          border: "2px solid #475569",
          boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h3 style={{ margin: 0, fontSize: "20px", color: "#e5e7eb" }}>⚙️ {t("settings", lang)}</h3>
          <button
            onClick={() => setShowSettings(false)}
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              border: "1px solid #64748b",
              background: "#334155",
              color: "#e5e7eb",
              cursor: "pointer",
              fontSize: "14px",
            }}
            >
            {t("close", lang)}
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "8px" }}>
              {t("usernameLabel", lang)}
            </label>
            <input
              type="text"
              value={user.username ?? "Player 1"}
              onChange={(e) => {
                setUserState({ username: e.target.value });
                setUser(getUserState());
              }}
              placeholder={t("usernamePlaceholder", lang)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#0f172a",
                color: "#e5e7eb",
                fontSize: "14px",
              }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "8px" }}>
              {t("languageLabel", lang)}
            </label>
            <select
              value={settings.language}
              onChange={(e) => setSettings((s) => ({ ...s, language: e.target.value as "zh" | "en" }))}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#0f172a",
                color: "#e5e7eb",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              <option value="zh">{t("languageOptionZh", lang)}</option>
              <option value="en">{t("languageOptionEn", lang)}</option>
            </select>
            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "6px" }}>
              {t("languageRecommend", lang)}
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "8px" }}>
              {t("bgColor", lang)}
            </label>
            <select
              value={settings.backgroundColor}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  backgroundColor: e.target.value as "default" | "warm" | "blue" | "purple",
                }))
              }
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #475569",
                background: "#0f172a",
                color: "#e5e7eb",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              <option value="default">{t("bgDefault", lang)}</option>
              <option value="warm">{t("bgWarm", lang)}</option>
              <option value="blue">{t("bgBlue", lang)}</option>
              <option value="purple">{t("bgPurple", lang)}</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "8px" }}>
              {t("mouseSensitivity", lang)} {settings.mouseSensitivity.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={settings.mouseSensitivity}
              onChange={(e) =>
                setSettings((s) => ({ ...s, mouseSensitivity: parseFloat(e.target.value) || 1 }))
              }
              style={{ width: "100%", accentColor: "#f97316" }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "8px" }}>
              {t("redeemCodeTitle", lang)}
            </label>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input
                type="text"
                value={redeemCodeInput}
                onChange={(e) => { setRedeemCodeInput(e.target.value); setRedeemCodeMessage(null); }}
                placeholder={t("redeemCodePlaceholder", lang)}
                style={{
                  flex: 1,
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #475569",
                  background: "#0f172a",
                  color: "#e5e7eb",
                  fontSize: "14px",
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const ok = redeemCode(redeemCodeInput);
                  setRedeemCodeMessage(ok ? "success" : "invalid");
                  if (ok) {
                    setUser(getUserState());
                    setRedeemCodeInput("");
                  }
                }}
                style={{
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#f97316",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {t("redeemCodeButton", lang)}
              </button>
            </div>
            {redeemCodeMessage === "success" && (
              <div style={{ fontSize: "12px", color: "#22c55e", marginTop: "6px" }}>{t("redeemCodeSuccess", lang)}</div>
            )}
            {redeemCodeMessage === "invalid" && (
              <div style={{ fontSize: "12px", color: "#ef4444", marginTop: "6px" }}>{t("redeemCodeInvalid", lang)}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (screen === "login") {
    return (
      <div
        style={{
          fontFamily: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
          padding: "24px",
          background: backgroundGradient,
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
        {topRightBar(false)}
        {settingsModal}
        <h1 style={{ fontSize: "28px", fontWeight: 800, color: "#f97316", marginBottom: "8px" }}>
          {t("appTitle", lang)}
        </h1>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }}>{t("loginPrompt", lang)}</p>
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
            📱 {t("loginPhone", lang)}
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
            ✉️ {t("loginEmail", lang)}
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
            {t("loginWechat", lang)}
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
            {t("loginGuest", lang)}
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
          background: backgroundGradient,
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
        {topRightBar(true)}
        {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} lang={lang} />}
        {settingsModal}
        {/* 公告栏：直接放在原布局之上 */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            marginBottom: "8px",
            maxWidth: "520px",
          }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
              borderRadius: "16px",
              padding: "20px 24px",
              border: "2px solid #f97316",
              boxShadow: "0 8px 24px rgba(249,115,22,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <p
              style={{
                fontSize: "18px",
                fontWeight: 700,
                color: "#f97316",
                textAlign: "center",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              🎮 {t("announcement1", lang)} 🦸 🎉
            </p>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
              borderRadius: "16px",
              padding: "20px 24px",
              border: "2px solid #a78bfa",
              boxShadow: "0 8px 24px rgba(167,139,250,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <p
              style={{
                fontSize: "18px",
                fontWeight: 700,
                color: "#a78bfa",
                textAlign: "center",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              💀 {t("announcement2", lang)} 🔮 ⚡
            </p>
          </div>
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
          {t("appTitle", lang)}
        </h1>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }}>
          {t("selectMode", lang)}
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
            {t("personalDuel", lang)}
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
            {t("teamDuel", lang)}
          </button>
          <button
            onClick={() => {
              setDuelOpponent(null);
              setScreen("duelLobby");
            }}
            style={{
              padding: "16px 24px",
              borderRadius: "12px",
              border: "2px solid #a78bfa",
              background: "#0f172a",
              color: "#e5e7eb",
              fontSize: "18px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t("duelArena", lang)}
          </button>
        </div>
        <p style={{ fontSize: "12px", color: "#64748b", marginTop: "16px" }}>
          {t("personalDuelDesc", lang)}
        </p>
        {showRechargeUnavailable && (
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
                maxWidth: "280px",
                border: "2px solid #f97316",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "16px", color: "#e5e7eb" }}>
                {t("rechargeUnavailable", lang)}
              </div>
              <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "20px" }}>
                {t("rechargeComing", lang)}
              </p>
              <button
                onClick={() => setShowRechargeUnavailable(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#f97316",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {t("confirm", lang)}
              </button>
            </div>
          </div>
        )}
        {botInviteFrom && (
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
                maxWidth: "320px",
                border: "2px solid #a78bfa",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "8px" }}>
                {botInviteFrom.displayName}
              </div>
              <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "20px", color: "#e5e7eb" }}>
                {t("duelInviteMessage", lang)}
              </div>
              <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
                <button
                  onClick={() => {
                    setDuelOpponent({ displayName: botInviteFrom.displayName });
                    setBotInviteFrom(null);
                    setScreen("duelLobby");
                  }}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#22c55e",
                    color: "#fff",
                    fontWeight: 600,
                    cursor: "pointer",
                    fontSize: "14px",
                  }}
                >
                  {t("duelAccept", lang)}
                </button>
                <button
                  onClick={() => {
                    setBotInviteFrom(null);
                    setShowDuelKickedOut(true);
                  }}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "2px solid #ef4444",
                    background: "transparent",
                    color: "#ef4444",
                    fontWeight: 600,
                    cursor: "pointer",
                    fontSize: "14px",
                  }}
                >
                  {t("duelReject", lang)}
                </button>
              </div>
            </div>
          </div>
        )}
        {showDuelKickedOut && (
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
                maxWidth: "320px",
                border: "2px solid #ef4444",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "20px", color: "#e5e7eb" }}>
                {t("duelKickedOut", lang)}
              </div>
              <button
                onClick={() => setShowDuelKickedOut(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#64748b",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                {t("confirm", lang)}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === "duelLobby") {
    const humanName = getUserState().username?.trim() || "Player 1";
    return (
      <div
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "24px",
          background: backgroundGradient,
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
        {topRightBar(true)}
        <button
          onClick={() => setScreen("start")}
          style={{
            position: "absolute",
            top: "16px",
            left: "16px",
            padding: "8px 16px",
            borderRadius: "8px",
            border: "2px solid #64748b",
            background: "transparent",
            color: "#94a3b8",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          {t("back", lang)}
        </button>
        <h2 style={{ fontSize: "24px", fontWeight: 700, color: "#a78bfa", marginBottom: "8px" }}>
          {t("duelLobbyTitle", lang)}
        </h2>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "24px" }}>
          {t("duelAddOpponent", lang)}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap", justifyContent: "center" }}>
          <div
            style={{
              padding: "20px 28px",
              borderRadius: "12px",
              border: "2px solid #334155",
              background: "#1e293b",
              minWidth: "140px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }}>You</div>
            <div style={{ fontWeight: 600 }}>{humanName}</div>
          </div>
          <button
            onClick={() => setDuelAddOpponentOpen(duelAddOpponentOpen === null ? "choice" : null)}
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              border: "2px dashed #a78bfa",
              background: duelOpponent ? "#1e293b" : "rgba(167,139,250,0.15)",
              color: "#a78bfa",
              fontSize: "28px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            +
          </button>
          {duelOpponent ? (
            <div
              style={{
                padding: "20px 28px",
                borderRadius: "12px",
                border: "2px solid #a78bfa",
                background: "#1e293b",
                minWidth: "140px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }}>Opponent</div>
              <div style={{ fontWeight: 600 }}>{duelOpponent.displayName}</div>
            </div>
          ) : duelAddOpponentOpen === "choice" ? (
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={() => setDuelAddOpponentOpen("bot")}
                style={{
                  padding: "12px 20px",
                  borderRadius: "8px",
                  border: "2px solid #64748b",
                  background: "#1e293b",
                  color: "#e5e7eb",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                {t("duelSelectBot", lang)}
              </button>
              <button
                onClick={() => setDuelAddOpponentOpen("online")}
                style={{
                  padding: "12px 20px",
                  borderRadius: "8px",
                  border: "2px solid #64748b",
                  background: "#1e293b",
                  color: "#e5e7eb",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                {t("duelOnlinePlayers", lang)}
              </button>
            </div>
          ) : (duelAddOpponentOpen === "bot" || duelAddOpponentOpen === "online") ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "200px", overflowY: "auto" }}>
              {(duelAddOpponentOpen === "bot" ? duelLobbyBotList : duelLobbyOnlineList).map((name) => (
                <button
                  key={name}
                  onClick={() => {
                    setDuelOpponent({ displayName: name });
                    setDuelAddOpponentOpen(null);
                  }}
                  style={{
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "1px solid #475569",
                    background: "#1e293b",
                    color: "#e5e7eb",
                    cursor: "pointer",
                    fontSize: "14px",
                    textAlign: "left",
                  }}
                >
                  {name}
                </button>
              ))}
              <button
                onClick={() => setDuelAddOpponentOpen("choice")}
                style={{
                  padding: "8px",
                  fontSize: "12px",
                  color: "#94a3b8",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {t("back", lang)}
              </button>
            </div>
          ) : null}
        </div>
        {duelOpponent && (
          <button
            onClick={() => {
              setGameMode("personal");
              setScreen("characterSelect");
            }}
            style={{
              padding: "14px 28px",
              borderRadius: "12px",
              border: "none",
              background: "#a78bfa",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            {t("duelStartMatch", lang)}
          </button>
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
          background: backgroundGradient,
          color: "#e5e7eb",
          minHeight: "100vh",
          boxSizing: "border-box",
        }}
      >
        {topRightBar(true)}
        {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} lang={lang} />}
        {settingsModal}
        <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>
          {duelOpponent ? t("characterSelectDuel", lang) : gameMode === "team" ? t("characterSelectTeam", lang) : t("characterSelectPersonal", lang)}
        </h2>
        <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "16px" }}>
          {t("unlockHint", lang)}
        </p>
        <div
          style={{
            display: "flex",
            gap: "24px",
            marginBottom: "24px",
            flexWrap: "wrap",
          }}
        >
          {gameMode === "team" ? (
            <button
              type="button"
              onClick={() => setShowRankListModal(true)}
              style={{
                padding: "12px 20px",
                borderRadius: "10px",
                background: "#1e293b",
                border: "1px solid #334155",
                flex: "1 1 200px",
                minWidth: "180px",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }}>{t("teamRank", lang)}</div>
              <div style={{ fontSize: "18px", fontWeight: 700, color: "#f97316" }}>
                {getRankInfo("team").tierEmoji} {getRankInfo("team").tierName}
              </div>
              <div style={{ fontSize: "13px", color: "#e5e7eb" }}>
                {getRankInfo("team").isGodly
                  ? `${t("wins", lang)} ${getRankInfo("team").godlyWins}`
                  : `Lv.${getRankInfo("team").level} · ${getRankInfo("team").xpInLevel}/${getRankInfo("team").xpPerLevel} XP`}
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowRankListModal(true)}
              style={{
                padding: "12px 20px",
                borderRadius: "10px",
                background: "#1e293b",
                border: "1px solid #334155",
                flex: "1 1 200px",
                minWidth: "180px",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "4px" }}>{t("personalRank", lang)}</div>
              <div style={{ fontSize: "18px", fontWeight: 700, color: "#f97316" }}>
                {getRankInfo("personal").tierEmoji} {getRankInfo("personal").tierName}
              </div>
              <div style={{ fontSize: "13px", color: "#e5e7eb" }}>
                {getRankInfo("personal").isGodly
                  ? `${t("wins", lang)} ${getRankInfo("personal").godlyWins}`
                  : `Lv.${getRankInfo("personal").level} · ${getRankInfo("personal").xpInLevel}/${getRankInfo("personal").xpPerLevel} XP`}
              </div>
            </button>
          )}
        </div>

        {showRankListModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1100,
              background: "rgba(0,0,0,0.88)",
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
                maxWidth: "420px",
                maxHeight: "85vh",
                overflow: "auto",
                border: "2px solid #f97316",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "18px", color: "#f97316" }}>{t("allRanksTitle", lang)}</h3>
                <button
                  type="button"
                  onClick={() => setShowRankListModal(false)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #475569",
                    background: "transparent",
                    color: "#94a3b8",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  {t("close", lang)}
                </button>
              </div>
              <p style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "16px" }}>
                {t("rankRewardDesc", lang)}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {RANK_TIERS.map((tier, tierIndex) => {
                  const personalReached = user.highestPersonalTierIndex >= tierIndex;
                  const teamReached = user.highestTeamTierIndex >= tierIndex;
                  const levelText = tier.levels === 0 ? t("winCount", lang) : `${t("levelRange", lang)}${tier.levels}`;
                  return (
                    <div
                      key={tier.name}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "8px",
                        background: personalReached || teamReached ? "#0f172a" : "#334155",
                        border: `1px solid ${personalReached || teamReached ? "#f97316" : "#475569"}`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span style={{ fontSize: "20px" }}>{tier.emoji}</span>
                        <span style={{ fontWeight: 700, color: "#e5e7eb" }}>{tier.name}</span>
                        <span style={{ fontSize: "12px", color: "#94a3b8" }}>{levelText}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "6px" }}>
                        {t("rewardUnlock", lang)}
                      </div>
                      <div style={{ display: "flex", gap: "12px", fontSize: "11px" }}>
                        <span style={{ color: personalReached ? "#22c55e" : "#64748b" }}>
                          {t("personal", lang)} {personalReached ? t("reached", lang) : t("notReached", lang)}
                        </span>
                        <span style={{ color: teamReached ? "#22c55e" : "#64748b" }}>
                          {t("team", lang)} {teamReached ? t("reached", lang) : t("notReached", lang)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          {ROLE_TEMPLATES.filter((r) => r.id !== DIVINE_GENERAL_ROLE_ID || isDivineGeneralVisible()).map((role) => {
            const unlocked = isRoleUnlocked(role.id);
            const isDivineGeneral = role.id === DIVINE_GENERAL_ROLE_ID;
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
                      startGame(gameMode, role.id, duelOpponent?.displayName);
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
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                    <div style={{ fontWeight: 700 }}>{getRoleNameI18n(role.id, lang)}</div>
                    {isDivineGeneral && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          hideDivineGeneral();
                          setUser(getUserState());
                          if (previewRoleId === role.id) setPreviewRoleId(null);
                          if (selectedRoleId === role.id) setSelectedRoleId(null);
                        }}
                        style={{
                          padding: "2px 8px",
                          borderRadius: "6px",
                          border: "1px solid #64748b",
                          background: "#334155",
                          color: "#94a3b8",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                        title={t("hideDivineGeneralHint", lang)}
                      >
                        {t("hideDivineGeneral", lang)}
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                    {t("maxHp", lang)} {role.maxHp} · {role.skills.length} {t("skills", lang)}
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
            onLock={() => selectedRoleId && startGame(gameMode, selectedRoleId, duelOpponent?.displayName)}
            onUnlockWithGames={() => {
              if (!selectedRoleId) return;
              const ok = unlockRoleWithGames(selectedRoleId);
              if (ok) setUser(getUserState());
            }}
            onBack={() => setPreviewRoleId(null)}
            lang={lang}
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
              {t("backShort", lang)}
            </button>
          </div>
        )}
        {showRechargeUnavailable && (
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
                maxWidth: "280px",
                border: "2px solid #f97316",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "16px", color: "#e5e7eb" }}>
                {t("rechargeUnavailable", lang)}
              </div>
              <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "20px" }}>
                {t("rechargeComing", lang)}
              </p>
              <button
                onClick={() => setShowRechargeUnavailable(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#f97316",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {t("confirm", lang)}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === "loading") {
    const fact = getLoadingFact(loadingFactIndex, lang);
    return (
      <div
        style={{
          fontFamily: '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
          padding: 0,
          background: "linear-gradient(180deg, #1a0f0a 0%, #2c1810 50%, #1a0f0a 100%)",
          color: "#f5e6d3",
          minHeight: "100vh",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "32px",
        }}
      >
        <div style={{ fontSize: "22px", fontWeight: 700, color: "#b8860b" }}>
          {t("loadingPreparing", lang)}
        </div>
        <div
          style={{
            width: "min(320px, 85vw)",
            height: "12px",
            background: "#4a3728",
            borderRadius: "6px",
            overflow: "hidden",
            border: "1px solid #8b6914",
          }}
        >
          <div
            style={{
              width: `${loadingProgress}%`,
              height: "100%",
              background: "linear-gradient(90deg, #8b6914, #b8860b)",
              borderRadius: "6px",
              transition: "width 0.05s ease-out",
            }}
          />
        </div>
        <div style={{ fontSize: "14px", color: "#c4a574", textAlign: "center", maxWidth: "320px", lineHeight: 1.5 }}>
          {fact}
        </div>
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
        background: backgroundGradient,
        color: theme.text,
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      {topRightBar(false)}
      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} lang={lang} />}
      {settingsModal}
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
              {t("awakeningTitle", lang)}
            </div>
            <p style={{ fontSize: "16px", color: theme.textMuted, marginBottom: "32px", lineHeight: 1.5 }}>
              {t("awakeningDesc", lang)}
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
              {t("start", lang)}
            </button>
          </div>
        </div>
      )}

      {showRestartConfirm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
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
              border: `2px solid ${theme.border}`,
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "320px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "16px", fontWeight: 600, marginBottom: "16px", color: theme.text }}>
              {t("restartConfirm", lang)}
            </div>
            <div style={{ fontSize: "13px", color: theme.textMuted, marginBottom: "20px" }}>
              {t("restartDesc", lang)}
            </div>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                onClick={() => setShowRestartConfirm(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: `2px solid ${theme.border}`,
                  background: "transparent",
                  color: theme.text,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {t("cancel", lang)}
              </button>
              <button
                onClick={handleRestartConfirm}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: theme.accentRed,
                  color: theme.text,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {t("confirm", lang)}
              </button>
            </div>
          </div>
        </div>
      )}

      {gameEndResult && showSettlementDetail && (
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
              background: theme.surface,
              border: `2px solid ${theme.borderGold}`,
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "360px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "20px", color: theme.borderGold }}>
              {t("settlementTitle", lang)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px", textAlign: "left" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: theme.textMuted }}>{t("kills", lang)}</span>
                <span style={{ fontWeight: 600, color: theme.text }}>{gameEndResult.kills}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: theme.textMuted }}>{t("damageDealt", lang)}</span>
                <span style={{ fontWeight: 600, color: theme.accentRed }}>{gameEndResult.damageDealt}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: theme.textMuted }}>{t("damageReceived", lang)}</span>
                <span style={{ fontWeight: 600, color: theme.accentBlue }}>{gameEndResult.damageReceived}</span>
              </div>
              <div style={{ borderTop: `1px solid ${theme.border}`, marginTop: "4px", paddingTop: "12px" }}>
                <div style={{ fontSize: "12px", color: theme.textMuted, marginBottom: "4px" }}>{t("rank", lang)}</div>
                <div style={{ fontSize: "14px", color: theme.text }}>
                  {gameEndResult.oldRankStr} → {gameEndResult.newRankStr}
                </div>
              </div>
              {gameEndResult.xpChange !== 0 && (
              <div
                style={{
                  fontSize: "16px",
                  fontWeight: 700,
                  color: gameEndResult.xpChange >= 0 ? theme.accentGreen : theme.accentRed,
                }}
              >
                {t("xpThisGame", lang)} {gameEndResult.xpChange >= 0 ? "+" : ""}{gameEndResult.xpChange}
              </div>
              )}
            </div>
            <button
              onClick={() => { setShowSettlementDetail(false); handleRestart(); }}
              style={{
                padding: "12px 24px",
                borderRadius: "8px",
                border: "none",
                background: theme.borderGold,
                color: theme.bg,
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "14px",
              }}
              >
                {t("confirm", lang)}
              </button>
          </div>
        </div>
      )}

      {gameEndResult && !showSettlementDetail && (
        <div
          style={{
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
          }}
        >
          <span style={{ fontSize: "14px", fontWeight: 600, color: theme.text }}>{t("gameEnded", lang)}</span>
          <button
            onClick={() => setShowSettlementDetail(true)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: theme.borderGold,
              color: theme.bg,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {t("settlement", lang)}
          </button>
          <button
            onClick={() => setShowRestartConfirm(true)}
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
            {t("restartBtn", lang)}
          </button>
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
              {t("youAreUnderAttack", lang)}
            </div>
            <div style={{ fontSize: "14px", color: theme.text, marginBottom: "12px" }}>
              {(() => {
                const atkName = pendingBotAttack.card
                  ? getCardName(
                      state.players.find((p) => p.playerId === pendingBotAttack.botId)?.handCards.find(
                        (x) => x.instanceId === pendingBotAttack.card!.cardInstanceId
                      )?.templateId ?? "",
                      lang
                    )
                  : pendingBotAttack.skill
                    ? getSkillName(pendingBotAttack.skill.skillTemplateId, lang)
                    : t("unknown", lang);
                return lang === "zh"
                  ? `${pendingBotAttack.botId} ${t("usedOnYou", lang)} [${atkName}]：${pendingBotAttack.effectSummary}`
                  : `${pendingBotAttack.botId} ${t("usedOnYou", lang)} [${atkName}]: ${pendingBotAttack.effectSummary}`;
              })()}
            </div>
            <div style={{ fontSize: "13px", color: theme.textMuted, marginBottom: "16px" }}>
              {t("defenseHint", lang)}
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
                    const defenseName = getCardName(c.templateId, lang);
                    const attacker = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                    const attackerRoleName = attacker ? roleName(attacker, lang) : pendingBotAttack!.botId;
                    const botForCard = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                    const cardInst = pendingBotAttack!.card
                      ? botForCard?.handCards.find((x) => x.instanceId === pendingBotAttack!.card!.cardInstanceId)
                      : null;
                    const attackName = pendingBotAttack!.card
                      ? getCardName(cardInst?.templateId ?? "", lang)
                      : pendingBotAttack!.skill
                        ? getSkillName(pendingBotAttack!.skill.skillTemplateId, lang)
                        : "Attack";
                    appendLog(
                      lang === "zh"
                        ? `玩家${roleName(human, lang)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`
                        : `${roleName(human, lang)} blocked ${attackerRoleName}'s ${attackName} with ${defenseName}.`
                    );
                      showEffectOverlay(inferEffectKindFromCard(c), getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, null, tmpl?.name ?? "Defense");
                      setState(next);
                      setPendingBotAttack(null);
                      setTimeout(() => processNextBotAction(), getBotThinkingDelayMs());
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
                  {cardTitle(c, state, lang)}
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
                        const defenseName = getSkillName(s.templateId, lang);
                        const attacker = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                        const attackerRoleName = attacker ? roleName(attacker, lang) : pendingBotAttack!.botId;
                        const botForCard2 = state.players.find((p) => p.playerId === pendingBotAttack!.botId);
                        const cardInst2 = pendingBotAttack!.card
                          ? botForCard2?.handCards.find((x) => x.instanceId === pendingBotAttack!.card!.cardInstanceId)
                          : null;
                        const attackName = pendingBotAttack!.card
                          ? getCardName(cardInst2?.templateId ?? "", lang)
                          : pendingBotAttack!.skill
                            ? getSkillName(pendingBotAttack!.skill.skillTemplateId, lang)
                            : "Attack";
                        appendLog(
                          lang === "zh"
                            ? `玩家${roleName(human, lang)}成功用${defenseName}阻挡住了${attackerRoleName}发动的${attackName}！`
                            : `${roleName(human, lang)} blocked ${attackerRoleName}'s ${attackName} with ${defenseName}.`
                        );
                        showEffectOverlay(inferEffectKindFromSkill(s), getDisplayName(next, HUMAN_PLAYER_ID, lang) ?? HUMAN_PLAYER_ID, null, tmpl.name);
                        setState(next);
                        setPendingBotAttack(null);
                        setTimeout(() => processNextBotAction(), getBotThinkingDelayMs());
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
                    {getSkillName(s.templateId, lang)}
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
              {t("takeHit", lang)}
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
          <span style={{ fontSize: "14px", color: theme.textMuted, display: "block", marginBottom: "8px" }}>
            {t("skillUpgradeWaitForOthers", lang)}
          </span>
          <button
            onClick={handleExitWhileDead}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: `2px solid ${theme.accentRed}`,
              background: "transparent",
              color: theme.accentRed,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {t("exitGame", lang)}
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
            {t("skillUpgradePhase", lang)}{human.pendingSkillPoints ?? 0}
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
                  {canUpgrade && <div style={{ fontSize: "11px", color: theme.accentGreen }}>{t("upgradeLabel", lang)}</div>}
                </button>
              );
            })}
          </div>
          {skillUpgradeWaitEndsAt != null ? (
            <span style={{ fontSize: "14px", color: theme.textMuted }}>
              {t("skillUpgradeWaitForOthers", lang)}
            </span>
          ) : (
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
              {t("confirmEnterActionPhase", lang)}
            </button>
          )}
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
          {t("appTitle", lang)}
          {state.gameMode === "team" && (
            <span style={{ fontSize: "13px", color: theme.accentGreen, marginLeft: "6px" }}>{t("teamDuelShort", lang)}</span>
          )}
        </span>
        <span style={{ fontSize: "14px", color: theme.textMuted }}>
          {t("turnLabel", lang)} {state.currentTurn} · {t("phaseLabel", lang)} {state.currentPhase === "Draw" ? "1" : state.currentPhase === "SkillUpgrade" ? "2" : "3"}
        </span>
      </div>

      {human?.status !== "Alive" && state && !isGameOver(state) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "6px 12px",
            background: theme.surface,
            borderBottom: `1px solid ${theme.border}`,
            fontSize: "12px",
            color: theme.textMuted,
          }}
        >
          <span>{t("speedUpHint", lang)}</span>
          <button
            type="button"
            onClick={() => setSpeedUpWhenDead((v) => !v)}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: `1px solid ${theme.border}`,
              background: speedUpWhenDead ? theme.borderGold : theme.surfaceCard,
              color: speedUpWhenDead ? theme.bg : theme.text,
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            {speedUpWhenDead ? t("speedUpOn", lang) : t("speedUpOff", lang)}
          </button>
        </div>
      )}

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
              {t("coreName", lang)}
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
              const isReviveAction =
                pendingAction?.type === "skill" &&
                isReviveSkill(pendingAction.skillTemplateId);
              const canTarget =
                !pendingAction ||
                (isDamageAction &&
                  p.status === "Alive" &&
                  validDamageTargetIds.has(p.playerId)) ||
                (isReviveAction &&
                  p.status === "Dead" &&
                  validReviveTargetIds.has(p.playerId));
              const hpPct = Math.max(0, (p.role.currentHp / p.role.maxHp) * 100);
              const shieldPct = Math.min(100, (p.role.shield / (p.role.maxHp + 2)) * 50);
              return (
                <div
                  key={p.playerId}
                  onClick={() => {
                    if (!pendingAction) return;
                    if (pendingAction.type === "card") {
                      if (p.status !== "Alive" || !validDamageTargetIds.has(p.playerId)) return;
                      handlePlayCardImmediate(
                        pendingAction.cardId,
                        p.playerId
                      );
                    } else if (pendingAction.type === "skill") {
                      if (isReviveAction) {
                        if (p.status !== "Dead" || !validReviveTargetIds.has(p.playerId)) return;
                      } else if (p.status !== "Alive" || !validDamageTargetIds.has(p.playerId)) return;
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
                      <span style={{ fontSize: "9px", color: theme.textMuted }}>{p.displayName ?? p.playerId}</span>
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
                        {getRoleNameI18n(p.role.templateId, lang)}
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
                      {p.status === "Escaped"
                        ? t("statusEscaped", lang)
                        : `${p.role.currentHp}/${p.role.maxHp}${p.role.shield > 0 ? ` ${t("shieldShort", lang)}${p.role.shield}` : ""}`}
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
              <span style={{ fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>
                {t("handCards", lang)}{inSkillUpgradePhase ? t("handCardsLocked", lang) : ""}
              </span>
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
                human.handCards.map((c) => {
                  const canUseCard = human?.status === "Alive" && !inSkillUpgradePhase;
                  return (
                  <button
                    key={c.instanceId}
                    onClick={() => canUseCard && handlePlayCard(c)}
                    disabled={human?.status !== "Alive" || inSkillUpgradePhase}
                    style={{
                      background: canUseCard ? theme.surfaceCard : theme.bg,
                      border: `2px solid ${canUseCard ? theme.border : theme.bgLight}`,
                      borderRadius: "8px",
                      padding: "8px 10px",
                      textAlign: "left",
                      minWidth: "130px",
                      cursor: canUseCard ? "pointer" : "not-allowed",
                      fontSize: "12px",
                      color: theme.text,
                      opacity: canUseCard ? 1 : 0.6,
                      boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{cardTitle(c, state, lang)}</div>
                    <div style={{ fontSize: "11px", color: theme.textMuted }}>
                      {cardDescription(c)}
                    </div>
                  </button>
                ); })
              ) : human?.status !== "Alive" ? (
                <div style={{ fontSize: "12px", color: theme.textMuted }}>
                  {t("deadNoHand", lang)}
                </div>
              ) : (
                <div style={{ fontSize: "12px", color: theme.textMuted }}>
                  {t("handEmpty", lang)}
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
                {t("endTurn", lang)}
              </button>
              <button
                onClick={() => setShowRestartConfirm(true)}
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
                {t("restartBtn", lang)}
              </button>
              {human && human.status !== "Alive" && !isGameOver(state) && (
                <button
                  onClick={handleExitWhileDead}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: `2px solid ${theme.accentRed}`,
                    background: "transparent",
                    color: theme.accentRed,
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  {t("exitGame", lang)}
                </button>
              )}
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
                  <span style={{ fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>{t("roleSkills", lang)}</span>
                  <span style={{ fontSize: "11px", color: theme.textMuted }}>
                    {t("skillTargetHint", lang)}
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
                    const canUse =
                      human?.status === "Alive" ||
                      (human?.status === "Dead" &&
                        s.templateId === "skill_raise_ally" &&
                        !isOnCd);
                    return (
                      <button
                        key={s.templateId}
                        onClick={() => canUse && handleUseSkill(s)}
                        disabled={!canUse || isGameOver(state)}
                        style={{
                          background: !canUse ? theme.bg : theme.surfaceCard,
                          border: `1px solid ${theme.border}`,
                          borderRadius: "6px",
                          padding: "6px 8px",
                          textAlign: "left",
                          minWidth: "150px",
                          cursor: !canUse ? "not-allowed" : "pointer",
                          fontSize: "11px",
                          color: theme.text,
                          opacity: !canUse ? 0.6 : 1,
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{getSkillName(s.templateId, lang)}</div>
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
          <div style={{ marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: theme.borderGold }}>{t("battleLog", lang)}</div>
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
              <div>{t("noLog", lang)}</div>
            ) : (
              log.map((l, idx) => <div key={idx} style={{ marginBottom: "4px" }}>· {l}</div>)
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

