import "server-only";
import { prisma } from "@/lib/prisma";
import type {
  AnalyticsSummary,
  DailyUsagePoint,
  ModelUsageSlice,
} from "@/types/analytics";
import { getModel } from "@/lib/constants";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAILY_WINDOW = 14;

function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Aggregate a user's generation metrics into the analytics dashboard shape. */
export async function getAnalyticsSummary(
  userId: string,
): Promise<AnalyticsSummary> {
  const now = new Date();
  const today = startOfDay(now);
  const weekAgo = new Date(today.getTime() - 6 * DAY_MS);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const dailyStart = new Date(today.getTime() - (DAILY_WINDOW - 1) * DAY_MS);

  const [
    totals,
    requestsToday,
    requestsThisWeek,
    requestsThisMonth,
    modelGroups,
    reasoningGroups,
    recent,
  ] = await Promise.all([
    prisma.generationMetric.aggregate({
      where: { userId },
      _count: true,
      _avg: { ttftMs: true, tokensPerSecond: true, totalTimeMs: true },
      _sum: {
        totalTokens: true,
        promptTokens: true,
        completionTokens: true,
      },
    }),
    prisma.generationMetric.count({
      where: { userId, createdAt: { gte: today } },
    }),
    prisma.generationMetric.count({
      where: { userId, createdAt: { gte: weekAgo } },
    }),
    prisma.generationMetric.count({
      where: { userId, createdAt: { gte: monthStart } },
    }),
    prisma.generationMetric.groupBy({
      by: ["model"],
      where: { userId },
      _count: { _all: true },
      _sum: { totalTokens: true },
    }),
    prisma.generationMetric.groupBy({
      by: ["reasoningEnabled"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.generationMetric.findMany({
      where: { userId, createdAt: { gte: dailyStart } },
      select: { createdAt: true, totalTokens: true },
    }),
  ]);

  // Daily buckets (zero-filled across the window).
  const buckets = new Map<string, DailyUsagePoint>();
  for (let i = 0; i < DAILY_WINDOW; i++) {
    const date = isoDate(new Date(dailyStart.getTime() + i * DAY_MS));
    buckets.set(date, { date, requests: 0, tokens: 0 });
  }
  for (const row of recent) {
    const key = isoDate(startOfDay(row.createdAt));
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.requests += 1;
      bucket.tokens += row.totalTokens;
    }
  }

  const modelBreakdown: ModelUsageSlice[] = modelGroups
    .map((g) => ({
      model: getModel(g.model)?.label ?? g.model,
      requests: g._count._all,
      tokens: g._sum.totalTokens ?? 0,
    }))
    .sort((a, b) => b.requests - a.requests);

  const reasoningCounts = { Reasoning: 0, Standard: 0 };
  for (const g of reasoningGroups) {
    if (g.reasoningEnabled) reasoningCounts.Reasoning += g._count._all;
    else reasoningCounts.Standard += g._count._all;
  }

  return {
    totalRequests: totals._count,
    avgTtftMs: Math.round(totals._avg.ttftMs ?? 0),
    avgTps: Number((totals._avg.tokensPerSecond ?? 0).toFixed(2)),
    avgTotalTimeMs: Math.round(totals._avg.totalTimeMs ?? 0),
    totalTokens: totals._sum.totalTokens ?? 0,
    totalPromptTokens: totals._sum.promptTokens ?? 0,
    totalCompletionTokens: totals._sum.completionTokens ?? 0,
    requestsToday,
    requestsThisWeek,
    requestsThisMonth,
    daily: Array.from(buckets.values()),
    modelBreakdown,
    reasoningBreakdown: [
      { label: "Reasoning", requests: reasoningCounts.Reasoning },
      { label: "Standard", requests: reasoningCounts.Standard },
    ],
  };
}
