/** Aggregated analytics shape returned by `getAnalyticsSummary`. */

export interface DailyUsagePoint {
  /** ISO date (yyyy-mm-dd). */
  date: string;
  requests: number;
  tokens: number;
}

export interface ModelUsageSlice {
  model: string;
  requests: number;
  tokens: number;
}

export interface ReasoningUsageSlice {
  label: "Reasoning" | "Standard";
  requests: number;
}

export interface AnalyticsSummary {
  totalRequests: number;
  avgTtftMs: number;
  avgTps: number;
  avgTotalTimeMs: number;
  totalTokens: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  requestsToday: number;
  requestsThisWeek: number;
  requestsThisMonth: number;
  daily: DailyUsagePoint[];
  modelBreakdown: ModelUsageSlice[];
  reasoningBreakdown: ReasoningUsageSlice[];
}
