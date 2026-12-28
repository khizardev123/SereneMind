function toIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

type JournalLike = {
  _id: unknown;
  content: string;
  createdAt: Date;
  updatedAt?: Date;
  emotion?: string | null;
  confidence?: number | null;
  emotionConfidence?: number | null;
  emotionMessage?: string | null;
  contextInsight?: string | null;
  contextInsightUpdatedAt?: Date | null;
};

export type PublicJournalEntry = {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  emotion: string | null;
  confidence: number | null;
  emotionConfidence: number | null;
  emotionMessage: string | null;
  contextInsight: string | null;
  contextInsightUpdatedAt: string | null;
};

function normalizeConfidence(value: number | null | undefined): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null;
}

export function serializePublicJournalEntry(doc: JournalLike): PublicJournalEntry {
  const confidence =
    normalizeConfidence(doc.confidence) ??
    normalizeConfidence(doc.emotionConfidence);

  return {
    id: String(doc._id),
    content: doc.content,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt ?? doc.createdAt),
    emotion: doc.emotion ?? null,
    confidence,
    emotionConfidence:
      normalizeConfidence(doc.emotionConfidence) ?? confidence,
    emotionMessage: doc.emotionMessage ?? null,
    contextInsight: doc.contextInsight ?? null,
    contextInsightUpdatedAt: doc.contextInsightUpdatedAt
      ? toIso(doc.contextInsightUpdatedAt)
      : null,
  };
}
