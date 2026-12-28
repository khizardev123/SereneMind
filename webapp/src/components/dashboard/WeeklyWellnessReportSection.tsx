"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type WeeklyReportView = {
  id: string;
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  entryCount: number;
  dominantEmotion: string | null;
  secondaryEmotion: string | null;
  emotionDistribution: {
    emotion: string;
    count: number;
    percentage: number;
  }[];
  trend: string;
  moodStability: string;
  fluctuationLevel: string;
  transitionCount: number;
  summary: string | null;
  recommendations: string[];
  generatedAt: string | null;
};

const CHART_COLORS = [
  "#5B8A7A",
  "#7BA3A0",
  "#C4A484",
  "#8B7355",
  "#6B9080",
  "#A8B5A0",
];

function trendStatusLabel(trend: string): string {
  if (trend === "Improved") return "Improving";
  if (trend === "Declined") return "Declining";
  return "Stable";
}

function stabilityStars(moodStability: string): string {
  if (moodStability === "Stable") return "★★★★★";
  if (moodStability === "Moderately Stable") return "★★★★☆";
  return "★★☆☆☆";
}

function shortWeekLabel(weekStart: string, weekEnd: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  };
  const a = new Date(weekStart).toLocaleDateString("en-GB", opts);
  const b = new Date(weekEnd).toLocaleDateString("en-GB", opts);
  return `${a} – ${b}`;
}

function ReportCard({ report }: { report: WeeklyReportView }) {
  const chartData = report.emotionDistribution.map((d) => ({
    name: d.emotion,
    value: d.percentage,
  }));

  return (
    <article className="card-padded flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-foreground-secondary">
            Week
          </p>
          <h3 className="mt-1 font-serif text-xl text-foreground">
            {shortWeekLabel(report.weekStart, report.weekEnd)}
          </h3>
        </div>
        <div className="rounded-xl bg-section px-3 py-2 text-right">
          <p className="text-[10px] font-medium uppercase tracking-widest text-foreground-secondary">
            Overall status
          </p>
          <p className="mt-0.5 text-sm font-medium text-primary">
            {trendStatusLabel(report.trend)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-background-secondary/60 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-foreground-secondary">
            Dominant
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">
            {report.dominantEmotion || "—"}
          </p>
        </div>
        <div className="rounded-xl bg-background-secondary/60 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-foreground-secondary">
            Secondary
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">
            {report.secondaryEmotion || "—"}
          </p>
        </div>
        <div className="rounded-xl bg-background-secondary/60 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-foreground-secondary">
            Entries
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">
            {report.entryCount}
          </p>
        </div>
        <div className="rounded-xl bg-background-secondary/60 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-foreground-secondary">
            Mood stability
          </p>
          <p
            className="mt-1 text-sm tracking-tight text-primary"
            title={report.moodStability}
            aria-label={report.moodStability}
          >
            {stabilityStars(report.moodStability)}
          </p>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-foreground-secondary">
          Emotion distribution
        </p>
        {chartData.length === 0 ? (
          <p className="mt-2 text-sm text-foreground-secondary">
            No labeled emotions for this week yet.
          </p>
        ) : (
          <div className="mt-3 h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={72}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Share"]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border, #e5e7eb)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={14}>
                  {chartData.map((_, i) => (
                    <Cell
                      key={chartData[i].name}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {report.emotionDistribution.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-secondary">
            {report.emotionDistribution.map((d) => (
              <li key={d.emotion}>
                {d.emotion} {d.percentage}%
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-foreground-secondary">
          Fluctuations: {report.fluctuationLevel} · {report.transitionCount}{" "}
          emotion {report.transitionCount === 1 ? "change" : "changes"}
        </p>
      </div>

      {report.summary && (
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-foreground-secondary">
            Weekly journey
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
            {report.summary}
          </p>
        </div>
      )}

      {report.recommendations.length > 0 && (
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-foreground-secondary">
            Recommendations
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-foreground-secondary">
            {report.recommendations.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="text-primary" aria-hidden>
                  •
                </span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export function WeeklyWellnessReportSection() {
  const [reports, setReports] = useState<WeeklyReportView[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/weekly-report?limit=4", {
        credentials: "same-origin",
      });
      const data = (await res.json()) as {
        reports?: WeeklyReportView[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not load weekly reports.");
        return;
      }
      setReports(data.reports || []);
    } catch {
      setError("Could not load weekly reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const generateCurrentWeek = async (force = false) => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/weekly-report", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      const data = (await res.json()) as {
        report?: WeeklyReportView;
        error?: string;
      };
      if (!res.ok || !data.report) {
        setError(data.error || "Could not generate this week's report.");
        return;
      }
      setReports((prev) => {
        const rest = prev.filter((r) => r.id !== data.report!.id);
        return [data.report!, ...rest].sort(
          (a, b) =>
            new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime(),
        );
      });
    } catch {
      setError("Could not generate this week's report.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="mt-12" aria-labelledby="weekly-wellness-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Insights</p>
          <h2 id="weekly-wellness-heading" className="section-title mt-1 text-2xl">
            Weekly Emotional Wellness Report
          </h2>
          <p className="section-subtitle mt-2 max-w-xl">
            A calm overview of how your journal emotions unfolded this calendar
            week — built from the feelings already stored with your entries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary"
            disabled={generating}
            onClick={() => void generateCurrentWeek(false)}
          >
            {generating ? "Generating…" : "Generate this week"}
          </button>
          {reports.length > 0 && (
            <button
              type="button"
              className="rounded-xl border border-border bg-transparent px-4 py-2 text-sm text-foreground-secondary transition hover:bg-hover-bg disabled:opacity-60"
              disabled={generating}
              onClick={() => void generateCurrentWeek(true)}
            >
              Refresh
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="card-padded text-sm text-foreground-secondary">
          Loading wellness reports…
        </div>
      ) : reports.length === 0 ? (
        <div className="card-padded surface-secondary">
          <p className="text-sm text-foreground-secondary">
            No weekly reports yet. Journal a few entries, then generate your
            first emotional wellness report for this week.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {reports.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </section>
  );
}
