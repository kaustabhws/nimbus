"use client";

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type {
  ModelUsageSlice,
  ReasoningUsageSlice,
} from "@/types/analytics";

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function ModelBreakdown({ data }: { data: ModelUsageSlice[] }) {
  const config = { requests: { label: "Requests" } } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Model usage</CardTitle>
        <CardDescription>Requests by model.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyChart />
        ) : (
          <ChartContainer config={config} className="h-[240px] w-full">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ left: 8, right: 16 }}
            >
              <YAxis
                dataKey="model"
                type="category"
                tickLine={false}
                axisLine={false}
                width={120}
                fontSize={11}
              />
              <XAxis type="number" hide allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="requests" radius={[0, 4, 4, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function ReasoningBreakdown({
  data,
}: {
  data: ReasoningUsageSlice[];
}) {
  const total = data.reduce((sum, d) => sum + d.requests, 0);
  const config = {
    Reasoning: { label: "Reasoning", color: "var(--chart-1)" },
    Standard: { label: "Standard", color: "var(--chart-3)" },
  } satisfies ChartConfig;

  const pieData = data.map((d, i) => ({
    ...d,
    fill: i === 0 ? "var(--chart-1)" : "var(--chart-3)",
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reasoning usage</CardTitle>
        <CardDescription>
          Share of generations using reasoning mode.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <EmptyChart />
        ) : (
          <ChartContainer
            config={config}
            className="mx-auto aspect-square h-[240px]"
          >
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
              <Pie
                data={pieData}
                dataKey="requests"
                nameKey="label"
                innerRadius={56}
                strokeWidth={4}
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
      No data yet — start a conversation.
    </div>
  );
}
