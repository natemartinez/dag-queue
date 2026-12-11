import type { LatencySnapshot } from "./types";

const EMPTY: LatencySnapshot = { p50: 0, p95: 0, p99: 0, count: 0 };

export function percentile(samples: readonly number[], percentileRank: number): number {
  if (samples.length === 0) {
    return 0;
  }
  if (percentileRank <= 0) {
    return Math.min(...samples);
  }
  if (percentileRank >= 100) {
    return Math.max(...samples);
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const rank = Math.ceil((percentileRank / 100) * sorted.length);
  const index = Math.min(sorted.length - 1, Math.max(0, rank - 1));
  return sorted[index];
}

export function latencySnapshot(samples: readonly number[]): LatencySnapshot {
  if (samples.length === 0) {
    return EMPTY;
  }

  return {
    p50: percentile(samples, 50),
    p95: percentile(samples, 95),
    p99: percentile(samples, 99),
    count: samples.length,
  };
}
