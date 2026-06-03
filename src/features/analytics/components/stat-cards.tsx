import {
  Activity,
  Clock,
  Coins,
  Gauge,
  Hash,
  Timer,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatDuration } from "@/utils/format-duration";
import type { AnalyticsSummary } from "@/types/analytics";

function compact(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(n);
}

export function StatCards({ summary }: { summary: AnalyticsSummary }) {
  const stats = [
    {
      label: "Total requests",
      value: summary.totalRequests.toLocaleString(),
      icon: Activity,
    },
    {
      label: "Avg. TTFT",
      value: formatDuration(summary.avgTtftMs),
      icon: Timer,
    },
    {
      label: "Avg. tokens/sec",
      value: summary.avgTps.toFixed(2),
      icon: Gauge,
    },
    {
      label: "Avg. total time",
      value: formatDuration(summary.avgTotalTimeMs),
      icon: Clock,
    },
    {
      label: "Total tokens",
      value: compact(summary.totalTokens),
      icon: Coins,
    },
    {
      label: "Completion tokens",
      value: compact(summary.totalCompletionTokens),
      icon: Hash,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {stats.map((s) => (
        <Card key={s.label} className="overflow-hidden">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <s.icon className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">
                {s.label}
              </p>
              <p className="text-lg font-semibold tabular-nums">{s.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
