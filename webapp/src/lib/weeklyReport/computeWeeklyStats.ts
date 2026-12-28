/**
 * Calendar-week helpers and emotion stats for Weekly Wellness Reports.
 * Reuses stored journal emotions — does not re-run detection.
 */

export type JournalEmotionInput = {
  content: string;
  emotion?: string | null;
  confidence?: number | null;
  emotionConfidence?: number | null;
  createdAt: Date | string;
};

export type EmotionDistributionItem = {
  emotion: string;
  count: number;
  percentage: number;
};

export type WeeklyStats = {
  weekStart: Date;
  weekEnd: Date;
  entryCount: number;
  dominantEmotion: string | null;
  secondaryEmotion: string | null;
  emotionDistribution: EmotionDistributionItem[];
  trend: "Improved" | "Declined" | "Remained Stable";
  moodStability: "Stable" | "Moderately Stable" | "Highly Fluctuating";
  fluctuationLevel: "Low" | "Moderate" | "High";
  transitionCount: number;
  chronologicalEmotions: string[];
  excerpts: { emotion: string; text: string; at: string }[];
};

const POSITIVE = new Set([
  "happy",
  "joy",
  "joyful",
  "calm",
  "neutral",
  "normal",
  "stable",
  "hopeful",
  "hope",
  "love",
  "warm",
  "reflective",
]);

const NEGATIVE = new Set([
  "sad",
  "sadness",
  "anxiety",
  "anxious",
  "stress",
  "stressed",
  "anger",
  "angry",
  "fear",
  "fearful",
  "grief",
  "lonely",
  "loneliness",
  "hopeless",
  "depression",
  "frustrated",
  "empty",
]);

export function startOfWeekMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getUTCDay(); // 0 Sun … 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diff);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function endOfWeekSunday(weekStart: Date): Date {
  const end = new Date(weekStart);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
}

export function normalizeEmotionLabel(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const key = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    joy: "Happy",
    happy: "Happy",
    joyful: "Happy",
    love: "Warm",
    calm: "Calm",
    neutral: "Calm",
    normal: "Calm",
    stable: "Calm",
    reflective: "Calm",
    sadness: "Sad",
    sad: "Sad",
    anxiety: "Anxious",
    anxious: "Anxious",
    stress: "Stressed",
    stressed: "Stressed",
    anger: "Angry",
    angry: "Angry",
    fear: "Fearful",
    hopeful: "Hopeful",
    hope: "Hopeful",
    lonely: "Lonely",
    loneliness: "Lonely",
    grief: "Grief",
    frustrated: "Frustrated",
    hopeless: "Hopeless",
  };
  return map[key] ?? raw.trim().charAt(0).toUpperCase() + raw.trim().slice(1).toLowerCase();
}

function valence(label: string): number {
  const key = label.toLowerCase();
  if (POSITIVE.has(key) || POSITIVE.has(label.toLowerCase().split(" ")[0])) return 1;
  // check mapped keys
  const lower = label.toLowerCase();
  if (
    ["happy", "calm", "hopeful", "warm"].some((p) => lower.includes(p))
  ) {
    return 1;
  }
  if (NEGATIVE.has(key) || ["sad", "anxious", "stressed", "angry", "fear", "lonely", "grief", "hopeless"].some((n) => lower.includes(n))) {
    return -1;
  }
  return 0;
}

export function computeWeeklyStats(
  entries: JournalEmotionInput[],
  weekStart: Date,
  weekEnd: Date,
): WeeklyStats {
  const sorted = [...entries].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const labeled = sorted
    .map((e) => ({
      ...e,
      label: normalizeEmotionLabel(e.emotion),
    }))
    .filter((e) => e.label);

  const counts = new Map<string, number>();
  for (const e of labeled) {
    counts.set(e.label!, (counts.get(e.label!) || 0) + 1);
  }

  const totalLabeled = labeled.length || 1;
  const emotionDistribution: EmotionDistributionItem[] = [...counts.entries()]
    .map(([emotion, count]) => ({
      emotion,
      count,
      percentage: Math.round((count / totalLabeled) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);

  // Fix rounding so percentages sum ~100
  if (emotionDistribution.length > 0) {
    const sum = emotionDistribution.reduce((s, d) => s + d.percentage, 0);
    emotionDistribution[0].percentage =
      Math.round((emotionDistribution[0].percentage + (100 - sum)) * 10) / 10;
  }

  const dominantEmotion = emotionDistribution[0]?.emotion ?? null;
  const secondaryEmotion = emotionDistribution[1]?.emotion ?? null;

  const chronologicalEmotions = labeled.map((e) => e.label!);

  let transitionCount = 0;
  for (let i = 1; i < chronologicalEmotions.length; i++) {
    if (chronologicalEmotions[i] !== chronologicalEmotions[i - 1]) {
      transitionCount += 1;
    }
  }

  let fluctuationLevel: WeeklyStats["fluctuationLevel"] = "Low";
  if (transitionCount >= 4) fluctuationLevel = "High";
  else if (transitionCount >= 2) fluctuationLevel = "Moderate";

  let moodStability: WeeklyStats["moodStability"] = "Stable";
  if (fluctuationLevel === "High") moodStability = "Highly Fluctuating";
  else if (fluctuationLevel === "Moderate") moodStability = "Moderately Stable";

  // Trend: first third vs last third average valence
  let trend: WeeklyStats["trend"] = "Remained Stable";
  if (labeled.length >= 2) {
    const third = Math.max(1, Math.floor(labeled.length / 3));
    const startSlice = labeled.slice(0, third);
    const endSlice = labeled.slice(-third);
    const startAvg =
      startSlice.reduce((s, e) => s + valence(e.label!), 0) / startSlice.length;
    const endAvg =
      endSlice.reduce((s, e) => s + valence(e.label!), 0) / endSlice.length;
    const delta = endAvg - startAvg;
    if (delta >= 0.35) trend = "Improved";
    else if (delta <= -0.35) trend = "Declined";
  }

  const excerpts = labeled.slice(0, 8).map((e) => ({
    emotion: e.label!,
    text: e.content.trim().slice(0, 180),
    at: new Date(e.createdAt).toISOString(),
  }));

  return {
    weekStart,
    weekEnd,
    entryCount: sorted.length,
    dominantEmotion,
    secondaryEmotion,
    emotionDistribution,
    trend,
    moodStability,
    fluctuationLevel,
    transitionCount,
    chronologicalEmotions,
    excerpts,
  };
}

export function formatWeekRange(weekStart: Date, weekEnd: Date): string {
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  };
  const a = weekStart.toLocaleDateString("en-GB", opts);
  const b = weekEnd.toLocaleDateString("en-GB", opts);
  return `${a} – ${b}`;
}

export function defaultRecommendations(stats: WeeklyStats): string[] {
  const recs: string[] = [];
  if (stats.trend === "Improved") {
    recs.push("Notice what supported this brighter week and keep those habits in place.");
  } else if (stats.trend === "Declined") {
    recs.push("Be gentle with yourself — smaller check-ins and rest can help stabilize mood.");
  } else {
    recs.push("Steady weeks are valuable; keep journaling to stay aware of subtle shifts.");
  }
  if (stats.fluctuationLevel === "High") {
    recs.push("Emotional swings are common; short grounding breaks between tasks may help.");
  }
  if (stats.entryCount < 3) {
    recs.push("A few more journal entries next week will make your wellness picture clearer.");
  } else {
    recs.push("Continue writing when emotions feel intense — it builds useful self-insight.");
  }
  return recs.slice(0, 3);
}
