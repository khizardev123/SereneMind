"use client";

import { getEmotionDisplay } from "@/lib/serenemind/emotionDisplay";
import type { SessionEmotionSummary } from "./SessionSummaryModal";

export type SessionDividerItem = {
  kind: "divider";
  sessionId: string;
  sessionNumber: number;
  endedAt: string;
  dominantEmotion: string;
  emotionTransitions: number;
  summary: SessionEmotionSummary;
};

type Props = {
  item: SessionDividerItem;
  onViewSummary: (summary: SessionEmotionSummary) => void;
};

function formatEndedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Permanent visual breakpoint between logical emotional sessions.
 * Does not affect Pinecone memory or chat persistence.
 */
export function SessionDivider({ item, onViewSummary }: Props) {
  const dominant = getEmotionDisplay(item.dominantEmotion);

  return (
    <div
      className="my-2 flex w-full flex-col items-center px-2"
      role="separator"
      aria-label={`Session ${item.sessionNumber} complete`}
    >
      <div className="mb-3 h-px w-full max-w-md bg-gradient-to-r from-transparent via-border to-transparent" />
      <div className="w-full max-w-md rounded-2xl border border-border/60 bg-background-secondary/50 px-4 py-3.5 text-center shadow-sm backdrop-blur-sm">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-primary">
          Session {item.sessionNumber} Complete
        </p>
        <p className="mt-1 text-xs text-foreground-secondary">
          {formatEndedAt(item.endedAt)}
        </p>
        <div className="mt-3 flex items-center justify-center gap-6 text-sm">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-foreground-secondary">
              Dominant Emotion
            </p>
            <p className="mt-0.5 font-medium text-foreground">
              <span aria-hidden className="mr-1">
                {dominant.emoji}
              </span>
              {dominant.label}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-foreground-secondary">
              Emotion Changes
            </p>
            <p className="mt-0.5 font-medium text-foreground">
              {item.emotionTransitions}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onViewSummary(item.summary)}
          className="mt-3 text-xs font-medium text-primary underline-offset-2 transition hover:underline"
        >
          View Summary
        </button>
      </div>
      <div className="mt-3 h-px w-full max-w-md bg-gradient-to-r from-transparent via-border to-transparent" />
    </div>
  );
}
