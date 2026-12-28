"use client";

import { motion } from "framer-motion";
import { getEmotionDisplay } from "@/lib/serenemind/emotionDisplay";

export type SessionEmotionSummary = {
  session_id: string;
  dominant_emotion: string;
  emotion_transitions: number;
  journey: string;
  recommendation: string;
  emotion_timeline?: { emotion: string; confidence: number | null }[];
  ended_at?: string | null;
};

type Props = {
  summary: SessionEmotionSummary;
  /** Primary CTA — defaults to starting a new logical session. */
  primaryLabel?: string;
  onPrimary: () => void;
  /** Optional dismiss without starting a new session (backdrop / Esc). */
  onDismiss?: () => void;
};

export function SessionSummaryModal({
  summary,
  primaryLabel = "Start New Session",
  onPrimary,
  onDismiss,
}: Props) {
  const dominant = getEmotionDisplay(summary.dominant_emotion);
  const handleBackdrop = onDismiss ?? onPrimary;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-summary-title"
      onClick={handleBackdrop}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.25 }}
        className="max-h-[min(85dvh,36rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-border/70 bg-card p-6 shadow-elevated md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
          Session complete
        </p>
        <h2
          id="session-summary-title"
          className="mt-2 font-serif text-2xl text-foreground"
        >
          Session Summary
        </h2>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border/60 bg-background-secondary/40 p-4">
            <p className="text-[10px] font-medium uppercase tracking-wide text-foreground-secondary">
              Dominant Emotion
            </p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              <span aria-hidden className="mr-1.5">
                {dominant.emoji}
              </span>
              {dominant.label}
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-background-secondary/40 p-4">
            <p className="text-[10px] font-medium uppercase tracking-wide text-foreground-secondary">
              Emotion Changes
            </p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              {summary.emotion_transitions}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-sm font-medium text-foreground">Journey</p>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            {summary.journey}
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-medium text-foreground">Recommendation</p>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            {summary.recommendation}
          </p>
        </div>

        <button type="button" onClick={onPrimary} className="btn-primary mt-6 w-full">
          {primaryLabel}
        </button>
        {onDismiss && primaryLabel !== "Close" && (
          <button
            type="button"
            onClick={onDismiss}
            className="mt-2 w-full rounded-xl px-4 py-2.5 text-sm text-foreground-secondary transition hover:bg-hover-bg"
          >
            Keep reading history
          </button>
        )}
      </motion.div>
    </div>
  );
}
