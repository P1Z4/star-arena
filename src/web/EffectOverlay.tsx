import React, { useEffect } from "react";

export type EffectKind =
  | "fire"
  | "ice"
  | "lightning"
  | "dark"
  | "light"
  | "heal"
  | "shield"
  | "buff"
  | "control"
  | "damage"
  | "pierce"
  | "poison";

interface EffectOverlayProps {
  kind: EffectKind;
  sourceLabel: string;
  targetLabel: string | null;
  cardOrSkillName: string;
  onComplete: () => void;
}

const effectStyles: Record<
  EffectKind,
  { bg: string; border: string; icon: string; animation: string }
> = {
  fire: {
    bg: "rgba(248,113,113,0.25)",
    border: "2px solid rgba(239,68,68,0.9)",
    icon: "🔥",
    animation: "vfx-pulse-fire",
  },
  ice: {
    bg: "rgba(147,197,253,0.25)",
    border: "2px solid rgba(59,130,246,0.9)",
    icon: "❄️",
    animation: "vfx-pulse-ice",
  },
  lightning: {
    bg: "rgba(253,224,71,0.2)",
    border: "2px solid rgba(234,179,8,0.9)",
    icon: "⚡",
    animation: "vfx-pulse-lightning",
  },
  dark: {
    bg: "rgba(88,28,135,0.3)",
    border: "2px solid rgba(126,34,206,0.9)",
    icon: "🌑",
    animation: "vfx-pulse-dark",
  },
  light: {
    bg: "rgba(253,230,138,0.3)",
    border: "2px solid rgba(250,204,21,0.9)",
    icon: "✨",
    animation: "vfx-pulse-light",
  },
  heal: {
    bg: "rgba(52,211,153,0.25)",
    border: "2px solid rgba(34,197,94,0.9)",
    icon: "💚",
    animation: "vfx-pulse-heal",
  },
  shield: {
    bg: "rgba(56,189,248,0.25)",
    border: "2px solid rgba(14,165,233,0.9)",
    icon: "🛡️",
    animation: "vfx-pulse-shield",
  },
  buff: {
    bg: "rgba(167,139,250,0.25)",
    border: "2px solid rgba(139,92,246,0.9)",
    icon: "⬆️",
    animation: "vfx-pulse-buff",
  },
  control: {
    bg: "rgba(251,191,36,0.2)",
    border: "2px solid rgba(245,158,11,0.9)",
    icon: "🔒",
    animation: "vfx-pulse-control",
  },
  damage: {
    bg: "rgba(248,113,113,0.2)",
    border: "2px solid rgba(220,38,38,0.9)",
    icon: "💥",
    animation: "vfx-pulse-damage",
  },
  pierce: {
    bg: "rgba(196,181,253,0.25)",
    border: "2px solid rgba(129,140,248,0.9)",
    icon: "🗡️",
    animation: "vfx-pulse-pierce",
  },
  poison: {
    bg: "rgba(34,197,94,0.2)",
    border: "2px solid rgba(22,163,74,0.9)",
    icon: "☠️",
    animation: "vfx-pulse-poison",
  },
};

export const EffectOverlay: React.FC<EffectOverlayProps> = ({
  kind,
  sourceLabel,
  targetLabel,
  cardOrSkillName,
  onComplete,
}) => {
  const style = effectStyles[kind] ?? effectStyles.damage;

  useEffect(() => {
    const t = setTimeout(onComplete, 1200);
    return () => clearTimeout(t);
  }, [onComplete]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        className={style.animation}
        style={{
          padding: "20px 32px",
          borderRadius: "12px",
          background: style.bg,
          border: style.border,
          boxShadow: "0 0 40px rgba(0,0,0,0.4)",
          textAlign: "center",
          animation: "vfx-enter 0.3s ease-out",
        }}
      >
        <div style={{ fontSize: "48px", marginBottom: "8px" }}>{style.icon}</div>
        <div style={{ fontSize: "16px", fontWeight: 700, color: "#fff" }}>
          {cardOrSkillName}
        </div>
        <div style={{ fontSize: "13px", color: "#e5e7eb", marginTop: "4px" }}>
          {sourceLabel}
          {targetLabel ? ` → ${targetLabel}` : ""}
        </div>
      </div>
      <style>{`
        @keyframes vfx-enter {
          from { opacity: 0; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes vfx-pulse-fire {
          0%, 100% { box-shadow: 0 0 20px rgba(248,113,113,0.6); }
          50% { box-shadow: 0 0 40px rgba(239,68,68,0.9); }
        }
        @keyframes vfx-pulse-ice {
          0%, 100% { box-shadow: 0 0 20px rgba(147,197,253,0.6); }
          50% { box-shadow: 0 0 40px rgba(59,130,246,0.9); }
        }
        @keyframes vfx-pulse-lightning {
          0%, 100% { box-shadow: 0 0 20px rgba(253,224,71,0.6); }
          50% { box-shadow: 0 0 40px rgba(234,179,8,0.9); }
        }
        @keyframes vfx-pulse-dark {
          0%, 100% { box-shadow: 0 0 20px rgba(126,34,206,0.6); }
          50% { box-shadow: 0 0 40px rgba(88,28,135,0.9); }
        }
        @keyframes vfx-pulse-light {
          0%, 100% { box-shadow: 0 0 20px rgba(253,230,138,0.6); }
          50% { box-shadow: 0 0 40px rgba(250,204,21,0.9); }
        }
        @keyframes vfx-pulse-heal {
          0%, 100% { box-shadow: 0 0 20px rgba(52,211,153,0.6); }
          50% { box-shadow: 0 0 40px rgba(34,197,94,0.9); }
        }
        @keyframes vfx-pulse-shield {
          0%, 100% { box-shadow: 0 0 20px rgba(56,189,248,0.6); }
          50% { box-shadow: 0 0 40px rgba(14,165,233,0.9); }
        }
        @keyframes vfx-pulse-buff {
          0%, 100% { box-shadow: 0 0 20px rgba(167,139,250,0.6); }
          50% { box-shadow: 0 0 40px rgba(139,92,246,0.9); }
        }
        @keyframes vfx-pulse-control {
          0%, 100% { box-shadow: 0 0 20px rgba(251,191,36,0.6); }
          50% { box-shadow: 0 0 40px rgba(245,158,11,0.9); }
        }
        @keyframes vfx-pulse-damage {
          0%, 100% { box-shadow: 0 0 20px rgba(248,113,113,0.6); }
          50% { box-shadow: 0 0 40px rgba(220,38,38,0.9); }
        }
        @keyframes vfx-pulse-pierce {
          0%, 100% { box-shadow: 0 0 20px rgba(196,181,253,0.6); }
          50% { box-shadow: 0 0 40px rgba(129,140,248,0.9); }
        }
        @keyframes vfx-pulse-poison {
          0%, 100% { box-shadow: 0 0 20px rgba(34,197,94,0.6); }
          50% { box-shadow: 0 0 40px rgba(22,163,74,0.9); }
        }
        .vfx-pulse-fire { animation: vfx-pulse-fire 0.4s ease-in-out 2; }
        .vfx-pulse-ice { animation: vfx-pulse-ice 0.4s ease-in-out 2; }
        .vfx-pulse-lightning { animation: vfx-pulse-lightning 0.4s ease-in-out 2; }
        .vfx-pulse-dark { animation: vfx-pulse-dark 0.4s ease-in-out 2; }
        .vfx-pulse-light { animation: vfx-pulse-light 0.4s ease-in-out 2; }
        .vfx-pulse-heal { animation: vfx-pulse-heal 0.4s ease-in-out 2; }
        .vfx-pulse-shield { animation: vfx-pulse-shield 0.4s ease-in-out 2; }
        .vfx-pulse-buff { animation: vfx-pulse-buff 0.4s ease-in-out 2; }
        .vfx-pulse-control { animation: vfx-pulse-control 0.4s ease-in-out 2; }
        .vfx-pulse-damage { animation: vfx-pulse-damage 0.4s ease-in-out 2; }
        .vfx-pulse-pierce { animation: vfx-pulse-pierce 0.4s ease-in-out 2; }
        .vfx-pulse-poison { animation: vfx-pulse-poison 0.4s ease-in-out 2; }
      `}</style>
    </div>
  );
};
