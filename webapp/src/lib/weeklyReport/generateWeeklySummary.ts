import type { WeeklyStats } from "./computeWeeklyStats";
import { defaultRecommendations, formatWeekRange } from "./computeWeeklyStats";

const OLLAMA_BASE_URL =
  process.env.OLLAMA_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3";

type SummaryResult = {
  summary: string;
  recommendations: string[];
  source: "ollama" | "template";
};

function templateSummary(stats: WeeklyStats): SummaryResult {
  const range = formatWeekRange(stats.weekStart, stats.weekEnd);
  const dominant = stats.dominantEmotion || "varied emotions";
  const secondary = stats.secondaryEmotion
    ? ` with ${stats.secondaryEmotion} also present`
    : "";
  const journey =
    stats.chronologicalEmotions.length > 1
      ? `You moved through ${[...new Set(stats.chronologicalEmotions)].slice(0, 4).join(", ")}.`
      : "There was limited emotional variety in this week's entries.";

  const summary = [
    `For the week of ${range}, you wrote ${stats.entryCount} journal ${stats.entryCount === 1 ? "entry" : "entries"}.`,
    `The dominant tone was ${dominant}${secondary}.`,
    `Overall, your emotional well-being ${stats.trend === "Improved" ? "improved" : stats.trend === "Declined" ? "declined" : "remained fairly stable"} across the week.`,
    journey,
    `Mood stability was ${stats.moodStability.toLowerCase()} (${stats.transitionCount} emotion ${stats.transitionCount === 1 ? "change" : "changes"}).`,
    `Keep using SereneMind to notice patterns early and respond with care.`,
  ].join(" ");

  return {
    summary,
    recommendations: defaultRecommendations(stats),
    source: "template",
  };
}

/**
 * Ask local Ollama for a concise wellness summary.
 * Falls back to a deterministic template if Ollama is unavailable.
 */
export async function generateWeeklySummary(
  stats: WeeklyStats,
): Promise<SummaryResult> {
  if (stats.entryCount === 0) {
    return {
      summary:
        "No journal entries were found for this week yet. Write a few reflections and generate the report again to see your emotional wellness picture.",
      recommendations: [
        "Add at least two journal entries this week to unlock a fuller report.",
        "Even short notes help track how you are feeling over time.",
      ],
      source: "template",
    };
  }

  const fallback = templateSummary(stats);
  const range = formatWeekRange(stats.weekStart, stats.weekEnd);
  const dist = stats.emotionDistribution
    .map((d) => `${d.emotion} ${d.percentage}%`)
    .join(", ");
  const excerpts = stats.excerpts
    .map((e, i) => `${i + 1}. [${e.emotion}] ${e.text}`)
    .join("\n");

  const prompt = `You are a supportive wellness coach for SereneMind (mental health journaling).
Write a weekly emotional wellness summary of 120–180 words for a student user.

Week: ${range}
Entries: ${stats.entryCount}
Dominant emotion: ${stats.dominantEmotion || "n/a"}
Secondary emotion: ${stats.secondaryEmotion || "n/a"}
Emotion distribution: ${dist || "n/a"}
Trend: ${stats.trend}
Mood stability: ${stats.moodStability}
Emotion changes: ${stats.transitionCount} (${stats.fluctuationLevel})

Journal excerpts (emotions already detected — do not re-diagnose):
${excerpts || "(no excerpts)"}

Cover: emotional journey, overall condition, notable themes, and 2–3 brief supportive recommendations.
Tone: warm, non-clinical, hopeful. No medical diagnosis. No bullet lists in the journey paragraph.
End with a short line starting exactly with "RECOMMENDATIONS:" followed by 2–3 recommendations separated by " | ".`;

  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        keep_alive: "10m",
        messages: [
          {
            role: "system",
            content:
              "You write concise, compassionate weekly emotional wellness summaries.",
          },
          { role: "user", content: prompt },
        ],
        options: {
          temperature: 0.55,
          num_predict: 320,
          num_ctx: 2048,
        },
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      throw new Error(`Ollama HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      message?: { content?: string };
    };
    const content = (data.message?.content || "").trim();
    if (!content) throw new Error("Empty Ollama summary");

    let summary = content;
    let recommendations = fallback.recommendations;
    const marker = "RECOMMENDATIONS:";
    const idx = content.toUpperCase().lastIndexOf(marker);
    if (idx >= 0) {
      summary = content.slice(0, idx).trim();
      const recRaw = content.slice(idx + marker.length).trim();
      const parts = recRaw
        .split("|")
        .map((s) => s.replace(/^[\s•\-\d.]+/, "").trim())
        .filter(Boolean);
      if (parts.length >= 2) recommendations = parts.slice(0, 3);
    }

    // Clamp length roughly to 120–180 words if hugely long
    const words = summary.split(/\s+/);
    if (words.length > 200) {
      summary = words.slice(0, 180).join(" ") + "…";
    }

    return { summary, recommendations, source: "ollama" };
  } catch (err) {
    console.warn("[weeklyReport] Ollama summary fallback:", err);
    return fallback;
  }
}
