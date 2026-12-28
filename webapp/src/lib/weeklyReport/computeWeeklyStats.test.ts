import { describe, expect, it } from "vitest";
import {
  computeWeeklyStats,
  endOfWeekSunday,
  startOfWeekMonday,
} from "@/lib/weeklyReport/computeWeeklyStats";

describe("computeWeeklyStats", () => {
  it("computes distribution, trend, and fluctuations from stored emotions", () => {
    const weekStart = startOfWeekMonday(new Date("2026-07-17T12:00:00.000Z"));
    const weekEnd = endOfWeekSunday(weekStart);

    const stats = computeWeeklyStats(
      [
        {
          content: "Feeling low about exams",
          emotion: "sad",
          createdAt: "2026-07-13T10:00:00.000Z",
        },
        {
          content: "Still anxious",
          emotion: "anxiety",
          createdAt: "2026-07-14T10:00:00.000Z",
        },
        {
          content: "A bit calmer today",
          emotion: "calm",
          createdAt: "2026-07-16T10:00:00.000Z",
        },
        {
          content: "Happy after talking to a friend",
          emotion: "happy",
          createdAt: "2026-07-17T10:00:00.000Z",
        },
      ],
      weekStart,
      weekEnd,
    );

    expect(stats.entryCount).toBe(4);
    expect(stats.dominantEmotion).toBeTruthy();
    expect(stats.emotionDistribution.length).toBeGreaterThanOrEqual(2);
    expect(stats.transitionCount).toBe(3);
    expect(stats.fluctuationLevel).toBe("Moderate");
    expect(stats.trend).toBe("Improved");
    expect(["Stable", "Moderately Stable", "Highly Fluctuating"]).toContain(
      stats.moodStability,
    );
  });
});
