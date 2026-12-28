"use client";

import { getEmotionDisplay } from "@/lib/serenemind/emotionDisplay";

type Props = {
  emotion: string | null | undefined;
  className?: string;
};

/** Small badge for journal history rows. */
export function JournalEmotionBadge({ emotion, className = "" }: Props) {
  if (!emotion) return null;
  const display = getEmotionDisplay(emotion);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 ${className}`}
    >
      <span aria-hidden>{display.emoji}</span>
      {display.label}
    </span>
  );
}
