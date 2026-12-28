"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  Angry,
  Cloud,
  CloudRain,
  Frown,
  Heart,
  Leaf,
  Meh,
  Smile,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import {
  getEmotionDisplay,
  formatConfidencePercent,
} from "@/lib/serenemind/emotionDisplay";

type Props = {
  emotion: string | null | undefined;
  confidence?: number | null;
  /** When false, show a soft empty state instead of Calm defaults. */
  hasSignal?: boolean;
};

type AccentTheme = {
  accent: string;
  accentMuted: string;
  glow: string;
  Icon: LucideIcon;
};

/**
 * Soft accent themes — used only for border strip, icon, and status dot.
 * Card surface stays glass / card-toned to match SereneMind chrome.
 */
function resolveAccent(key: string): AccentTheme {
  const k = key.trim().toLowerCase();

  if (["joy", "happy", "joyful"].includes(k)) {
    return {
      accent: "#6ee7b7",
      accentMuted: "rgba(110, 231, 183, 0.18)",
      glow: "rgba(110, 231, 183, 0.35)",
      Icon: Smile,
    };
  }
  if (["calm", "neutral", "normal", "stable", "reflective"].includes(k)) {
    return {
      accent: "#7dd3fc",
      accentMuted: "rgba(125, 211, 252, 0.16)",
      glow: "rgba(125, 211, 252, 0.32)",
      Icon: Leaf,
    };
  }
  if (["hopeful", "hope"].includes(k)) {
    return {
      accent: "#2dd4bf",
      accentMuted: "rgba(45, 212, 191, 0.16)",
      glow: "rgba(45, 212, 191, 0.32)",
      Icon: Sun,
    };
  }
  if (["stress", "stressed", "burnout", "frustrated"].includes(k)) {
    return {
      accent: "#fbbf24",
      accentMuted: "rgba(251, 191, 36, 0.16)",
      glow: "rgba(251, 191, 36, 0.3)",
      Icon: Zap,
    };
  }
  if (["anxiety", "anxious"].includes(k)) {
    return {
      accent: "#fb923c",
      accentMuted: "rgba(251, 146, 60, 0.16)",
      glow: "rgba(251, 146, 60, 0.3)",
      Icon: AlertCircle,
    };
  }
  if (["sad", "sadness", "lonely", "loneliness", "isolated", "grief"].includes(k)) {
    return {
      accent: "#818cf8",
      accentMuted: "rgba(129, 140, 248, 0.16)",
      glow: "rgba(129, 140, 248, 0.32)",
      Icon: CloudRain,
    };
  }
  if (["depression", "hopeless", "empty"].includes(k)) {
    return {
      accent: "#a78bfa",
      accentMuted: "rgba(167, 139, 250, 0.16)",
      glow: "rgba(167, 139, 250, 0.32)",
      Icon: Cloud,
    };
  }
  if (["anger", "angry"].includes(k)) {
    return {
      accent: "#f87171",
      accentMuted: "rgba(248, 113, 113, 0.14)",
      glow: "rgba(248, 113, 113, 0.28)",
      Icon: Angry,
    };
  }
  if (["fear"].includes(k)) {
    return {
      accent: "#c4b5fd",
      accentMuted: "rgba(196, 181, 253, 0.16)",
      glow: "rgba(196, 181, 253, 0.28)",
      Icon: Frown,
    };
  }
  if (["love"].includes(k)) {
    return {
      accent: "#f9a8d4",
      accentMuted: "rgba(249, 168, 212, 0.14)",
      glow: "rgba(249, 168, 212, 0.28)",
      Icon: Heart,
    };
  }
  if (["surprise"].includes(k)) {
    return {
      accent: "#94a3b8",
      accentMuted: "rgba(148, 163, 184, 0.14)",
      glow: "rgba(148, 163, 184, 0.28)",
      Icon: Sparkles,
    };
  }

  return {
    accent: "#94a3b8",
    accentMuted: "rgba(148, 163, 184, 0.14)",
    glow: "rgba(148, 163, 184, 0.28)",
    Icon: Meh,
  };
}

function confidenceRatio(confidence: number | null | undefined): number {
  if (confidence == null || Number.isNaN(confidence)) return 0;
  const pct = confidence <= 1 ? confidence * 100 : confidence;
  return Math.max(0, Math.min(100, pct));
}

/**
 * Compact live emotion chip for the chat header (top-right, opposite avatar).
 * Visual-only enhancement — same props and emotion display helpers as before.
 */
export function CurrentEmotionIndicator({
  emotion,
  confidence,
  hasSignal = true,
}: Props) {
  const display = getEmotionDisplay(emotion);
  const theme = resolveAccent(hasSignal ? display.key : "neutral");
  const Icon = theme.Icon;
  const confPct = confidenceRatio(confidence);
  const confLabel = formatConfidencePercent(confidence);

  const signalKey = hasSignal
    ? `${display.key}:${confLabel}`
    : "idle";

  const [pulse, setPulse] = useState(false);
  const prevKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasSignal) {
      prevKeyRef.current = signalKey;
      return;
    }
    if (prevKeyRef.current === null) {
      prevKeyRef.current = signalKey;
      return;
    }
    if (prevKeyRef.current === signalKey) return;
    prevKeyRef.current = signalKey;
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 700);
    return () => window.clearTimeout(t);
  }, [signalKey, hasSignal]);

  return (
    <motion.div
      className="group relative flex-shrink-0 overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--glass)] shadow-[var(--shadow-card)] backdrop-blur-md transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]"
      style={{
        backgroundImage: `linear-gradient(135deg, ${theme.accentMuted} 0%, transparent 55%), linear-gradient(160deg, color-mix(in srgb, var(--card) 92%, transparent), color-mix(in srgb, var(--section-background) 88%, transparent))`,
      }}
      aria-live="polite"
      aria-label={
        hasSignal
          ? `Current emotion ${display.label}, confidence ${confLabel}`
          : "Current emotion awaiting first message"
      }
      layout
      transition={{ layout: { duration: 0.25, ease: "easeOut" } }}
    >
      {/* Left accent strip */}
      <motion.span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[3px] rounded-l-xl"
        animate={{ backgroundColor: theme.accent }}
        transition={{ duration: 0.45, ease: "easeInOut" }}
      />

      <div className="flex items-center gap-2.5 py-2 pl-3.5 pr-3">
        {/* Icon + status dot */}
        <div className="relative flex-shrink-0">
          <motion.div
            className="relative flex h-8 w-8 items-center justify-center rounded-full"
            style={{
              backgroundColor: theme.accentMuted,
              boxShadow: pulse ? `0 0 0 1px ${theme.glow}` : "none",
            }}
            animate={
              pulse
                ? {
                    scale: [1, 1.08, 1],
                    boxShadow: [
                      `0 0 0 0 ${theme.glow}`,
                      `0 0 12px 4px ${theme.glow}`,
                      `0 0 0 0 transparent`,
                    ],
                  }
                : { scale: 1 }
            }
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={hasSignal ? display.key : "idle"}
                className="flex"
                initial={{ opacity: 0, scale: 0.85, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -3 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <Icon
                  className="h-3.5 w-3.5"
                  style={{ color: theme.accent }}
                  strokeWidth={2.25}
                  aria-hidden
                />
              </motion.span>
            </AnimatePresence>

            {pulse && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ border: `1.5px solid ${theme.accent}` }}
                initial={{ opacity: 0.55, scale: 1 }}
                animate={{ opacity: 0, scale: 1.55 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            )}
          </motion.div>

          <motion.span
            aria-hidden
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--card)]"
            animate={{
              backgroundColor: hasSignal ? theme.accent : "#64748b",
              scale: pulse ? [1, 1.35, 1] : 1,
            }}
            transition={{ duration: pulse ? 0.65 : 0.4, ease: "easeOut" }}
          />
        </div>

        {/* Typography */}
        <div className="min-w-0 text-left">
          <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-foreground-secondary">
            Current Emotion
          </p>

          {hasSignal ? (
            <>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={display.label}
                  className="mt-0.5 truncate text-sm font-semibold leading-tight text-foreground"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                >
                  {display.label}
                </motion.p>
              </AnimatePresence>

              <div className="mt-1 flex items-center gap-1.5">
                <div
                  className="h-1 w-12 overflow-hidden rounded-full bg-border/70"
                  role="presentation"
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: theme.accent }}
                    initial={false}
                    animate={{ width: `${confPct}%` }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={confLabel}
                    className="text-[10px] tabular-nums text-foreground-secondary"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                  >
                    {confLabel}
                  </motion.p>
                </AnimatePresence>
              </div>
            </>
          ) : (
            <p className="mt-0.5 text-xs text-foreground-secondary">
              Share to begin
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
