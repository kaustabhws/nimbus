import type { Metadata } from "next";
import { ensureUser } from "@/lib/auth";
import { getAnalyticsSummary } from "@/features/analytics/queries";
import { StatCards } from "@/features/analytics/components/stat-cards";
import { UsageCharts } from "@/features/analytics/components/usage-charts";
import {
  ModelBreakdown,
  ReasoningBreakdown,
} from "@/features/analytics/components/breakdowns";
import { SidebarToggle } from "@/features/sidebar/components/sidebar-toggle";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await ensureUser();
  const summary = await getAnalyticsSummary(user.id);

  return (
    <div className="flex h-full flex-col overflow-y-auto scrollbar-thin">
      <header className="glass flex h-12 shrink-0 items-center gap-1.5 border-b px-3 md:px-6">
        <SidebarToggle />
        <h1 className="text-sm font-medium">Analytics</h1>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Performance overview
          </h2>
          <p className="text-sm text-muted-foreground">
            Generation metrics across all your conversations.
          </p>
        </div>

        <StatCards summary={summary} />

        <UsageCharts
          daily={summary.daily}
          periods={{
            today: summary.requestsToday,
            week: summary.requestsThisWeek,
            month: summary.requestsThisMonth,
          }}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <ModelBreakdown data={summary.modelBreakdown} />
          <ReasoningBreakdown data={summary.reasoningBreakdown} />
        </div>
      </div>
    </div>
  );
}
