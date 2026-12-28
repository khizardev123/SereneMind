import type { EmotionAnalysisResult } from "./types";
import { analyzeWithMockKeywords } from "./mockKeywordAnalyzer";

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

type AiJournalAnalysisResponse = {
  unified?: {
    emotion?: string;
    confidence?: number;
    semantic_summary?: string;
  };
  emotion?: {
    emotion?: string;
    confidence?: number;
  };
};

/**
 * Single entry point for emotion analysis.
 * Reuses the existing FastAPI unified model via AI-service `/analyze/journal`.
 * Falls back to the local keyword mock if the service is unavailable.
 */
export async function analyzeEmotion(text: string): Promise<EmotionAnalysisResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return analyzeWithMockKeywords(text);
  }

  try {
    const res = await fetch(`${AI_SERVICE_URL}/analyze/journal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed, language: "en" }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!res.ok) {
      throw new Error(`AI service responded ${res.status}`);
    }

    const data = (await res.json()) as AiJournalAnalysisResponse;
    const emotion =
      data.unified?.emotion || data.emotion?.emotion || "neutral";
    const confidenceRaw =
      data.unified?.confidence ?? data.emotion?.confidence ?? 0.5;
    const confidence =
      typeof confidenceRaw === "number" && !Number.isNaN(confidenceRaw)
        ? Math.min(1, Math.max(0, confidenceRaw))
        : 0.5;
    const message =
      data.unified?.semantic_summary?.trim() ||
      `Detected primary emotion: ${emotion}.`;

    return { emotion, confidence, message };
  } catch (err) {
    console.warn(
      "[analyzeEmotion] AI service unavailable, using mock fallback:",
      err,
    );
    return analyzeWithMockKeywords(text);
  }
}
