import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Journal } from "@/models/Journal";
import { WeeklyReport } from "@/models/WeeklyReport";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { mapInfrastructureFailure } from "@/lib/server/mapInfrastructureFailure";
import {
  computeWeeklyStats,
  endOfWeekSunday,
  formatWeekRange,
  startOfWeekMonday,
} from "@/lib/weeklyReport/computeWeeklyStats";
import { generateWeeklySummary } from "@/lib/weeklyReport/generateWeeklySummary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serializeReport(doc: {
  _id: unknown;
  weekStart: Date;
  weekEnd: Date;
  entryCount: number;
  dominantEmotion?: string | null;
  secondaryEmotion?: string | null;
  emotionDistribution?: {
    emotion: string;
    count: number;
    percentage: number;
  }[];
  trend: string;
  moodStability: string;
  fluctuationLevel: string;
  transitionCount: number;
  summary?: string | null;
  recommendations?: string[];
  generatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(doc._id),
    weekStart: new Date(doc.weekStart).toISOString(),
    weekEnd: new Date(doc.weekEnd).toISOString(),
    weekLabel: formatWeekRange(new Date(doc.weekStart), new Date(doc.weekEnd)),
    entryCount: doc.entryCount,
    dominantEmotion: doc.dominantEmotion ?? null,
    secondaryEmotion: doc.secondaryEmotion ?? null,
    emotionDistribution: doc.emotionDistribution ?? [],
    trend: doc.trend,
    moodStability: doc.moodStability,
    fluctuationLevel: doc.fluctuationLevel,
    transitionCount: doc.transitionCount,
    summary: doc.summary ?? null,
    recommendations: doc.recommendations ?? [],
    generatedAt: doc.generatedAt
      ? new Date(doc.generatedAt).toISOString()
      : null,
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await getAuthenticatedUser();
    if (!session?.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await connectDB();

    const weekParam = request.nextUrl.searchParams.get("week");
    const limitRaw = request.nextUrl.searchParams.get("limit");
    const limit = Math.min(
      12,
      Math.max(1, Number.parseInt(limitRaw || "6", 10) || 6),
    );

    if (weekParam) {
      const anchor = new Date(weekParam);
      if (Number.isNaN(anchor.getTime())) {
        return NextResponse.json(
          { error: "Invalid week date." },
          { status: 400 },
        );
      }
      const weekStart = startOfWeekMonday(anchor);
      const doc = await WeeklyReport.findOne({
        userId: session.sub,
        weekStart,
      }).lean();
      if (!doc) {
        return NextResponse.json({ report: null });
      }
      return NextResponse.json({ report: serializeReport(doc) });
    }

    const docs = await WeeklyReport.find({ userId: session.sub })
      .sort({ weekStart: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({
      reports: docs.map((d) => serializeReport(d)),
    });
  } catch (err: unknown) {
    const infra = mapInfrastructureFailure(err);
    if (infra) return NextResponse.json(infra.body, { status: infra.status });
    console.error("[api/weekly-report GET]", err);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthenticatedUser();
    if (!session?.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    let body: { weekStart?: string; force?: boolean } = {};
    try {
      const json = await request.json();
      if (json && typeof json === "object") {
        body = json as { weekStart?: string; force?: boolean };
      }
    } catch {
      // empty body → current week
    }

    const anchor = body.weekStart ? new Date(body.weekStart) : new Date();
    if (Number.isNaN(anchor.getTime())) {
      return NextResponse.json(
        { error: "Invalid weekStart." },
        { status: 400 },
      );
    }

    const weekStart = startOfWeekMonday(anchor);
    const weekEnd = endOfWeekSunday(weekStart);

    await connectDB();

    if (!body.force) {
      const cached = await WeeklyReport.findOne({
        userId: session.sub,
        weekStart,
      }).lean();
      if (cached) {
        return NextResponse.json({
          report: serializeReport(cached),
          cached: true,
        });
      }
    }

    const journals = await Journal.find({
      userId: session.sub,
      createdAt: { $gte: weekStart, $lte: weekEnd },
    })
      .sort({ createdAt: 1 })
      .lean();

    const stats = computeWeeklyStats(
      journals.map((j) => ({
        content: j.content,
        emotion: j.emotion ?? null,
        confidence: j.confidence ?? null,
        emotionConfidence: j.emotionConfidence ?? null,
        createdAt: j.createdAt,
      })),
      weekStart,
      weekEnd,
    );

    const { summary, recommendations, source } =
      await generateWeeklySummary(stats);

    const doc = await WeeklyReport.findOneAndUpdate(
      { userId: session.sub, weekStart },
      {
        userId: session.sub,
        weekStart,
        weekEnd,
        entryCount: stats.entryCount,
        dominantEmotion: stats.dominantEmotion,
        secondaryEmotion: stats.secondaryEmotion,
        emotionDistribution: stats.emotionDistribution,
        trend: stats.trend,
        moodStability: stats.moodStability,
        fluctuationLevel: stats.fluctuationLevel,
        transitionCount: stats.transitionCount,
        summary,
        recommendations,
        generatedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    if (!doc) {
      return NextResponse.json(
        { error: "Failed to save report." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      report: serializeReport(doc),
      cached: false,
      summarySource: source,
    });
  } catch (err: unknown) {
    const infra = mapInfrastructureFailure(err);
    if (infra) return NextResponse.json(infra.body, { status: infra.status });
    console.error("[api/weekly-report POST]", err);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
