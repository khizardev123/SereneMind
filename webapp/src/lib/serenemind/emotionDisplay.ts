/**
 * Shared emotion display helpers for chat + journal UI.
 * Maps analyzer labels (joy, sadness, anxiety, …) to friendly labels + emoji.
 */

export type EmotionDisplay = {
  key: string;
  label: string;
  emoji: string;
};

const EMOTION_DISPLAY: Record<string, EmotionDisplay> = {
  joy: { key: "joy", label: "Happy", emoji: "😊" },
  happy: { key: "happy", label: "Happy", emoji: "😊" },
  joyful: { key: "joyful", label: "Happy", emoji: "😊" },
  love: { key: "love", label: "Warm", emoji: "❤️" },
  surprise: { key: "surprise", label: "Surprised", emoji: "😲" },
  sadness: { key: "sadness", label: "Sad", emoji: "😔" },
  sad: { key: "sad", label: "Sad", emoji: "😔" },
  grief: { key: "grief", label: "Grief", emoji: "🕊️" },
  anger: { key: "anger", label: "Angry", emoji: "😠" },
  angry: { key: "angry", label: "Angry", emoji: "😠" },
  fear: { key: "fear", label: "Fearful", emoji: "😨" },
  anxiety: { key: "anxiety", label: "Anxious", emoji: "😟" },
  anxious: { key: "anxious", label: "Anxious", emoji: "😟" },
  stress: { key: "stress", label: "Stressed", emoji: "😰" },
  stressed: { key: "stressed", label: "Stressed", emoji: "😰" },
  calm: { key: "calm", label: "Calm", emoji: "😌" },
  neutral: { key: "neutral", label: "Calm", emoji: "😌" },
  normal: { key: "normal", label: "Calm", emoji: "😌" },
  stable: { key: "stable", label: "Calm", emoji: "😌" },
  hopeful: { key: "hopeful", label: "Hopeful", emoji: "🌱" },
  hope: { key: "hope", label: "Hopeful", emoji: "🌱" },
  lonely: { key: "lonely", label: "Lonely", emoji: "😔" },
  loneliness: { key: "loneliness", label: "Lonely", emoji: "😔" },
  isolated: { key: "isolated", label: "Isolated", emoji: "😔" },
  hopeless: { key: "hopeless", label: "Hopeless", emoji: "😞" },
  empty: { key: "empty", label: "Empty", emoji: "🫥" },
  burnout: { key: "burnout", label: "Burnout", emoji: "😰" },
  depression: { key: "depression", label: "Low", emoji: "😔" },
};

export function getEmotionDisplay(raw: string | null | undefined): EmotionDisplay {
  if (!raw) {
    return { key: "neutral", label: "Calm", emoji: "😌" };
  }
  const key = raw.trim().toLowerCase();
  return (
    EMOTION_DISPLAY[key] ?? {
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
      emoji: "😐",
    }
  );
}

export function formatConfidencePercent(confidence: number | null | undefined): string {
  if (confidence == null || Number.isNaN(confidence)) return "—";
  const pct = confidence <= 1 ? confidence * 100 : confidence;
  return `${Math.round(pct)}%`;
}
