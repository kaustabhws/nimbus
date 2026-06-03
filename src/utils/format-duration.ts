/** Format a millisecond duration for the metrics bar, e.g. 6380 -> "6.38 seconds". */
export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)} ms`;
  }
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Verbose variant used in metric detail rows, e.g. "6.38 seconds" / "4 milliseconds". */
export function formatDurationVerbose(ms: number): string {
  if (ms < 1000) {
    const v = Math.round(ms);
    return `${v} ${v === 1 ? "millisecond" : "milliseconds"}`;
  }
  return `${(ms / 1000).toFixed(2)} seconds`;
}

/** Round tokens/second to 2 decimals. */
export function formatTps(tps: number): string {
  return tps.toFixed(2);
}
