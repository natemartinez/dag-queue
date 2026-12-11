import { describe, expect, it } from "vitest";
import { latencySnapshot, percentile } from "../percentiles";

describe("percentile", () => {
  it("returns zero for an empty sample set", () => {
    expect(percentile([], 50)).toBe(0);
    expect(latencySnapshot([])).toEqual({ p50: 0, p95: 0, p99: 0, count: 0 });
  });

  it("returns the single sample for every rank", () => {
    expect(percentile([10], 50)).toBe(10);
    expect(percentile([10], 95)).toBe(10);
    expect(percentile([10], 99)).toBe(10);
  });

  it("uses nearest-rank percentiles on a known distribution", () => {
    const samples = Array.from({ length: 100 }, (_, index) => index + 1);
    expect(latencySnapshot(samples)).toEqual({
      p50: 50,
      p95: 95,
      p99: 99,
      count: 100,
    });
  });

  it("handles uneven buckets without interpolation", () => {
    expect(percentile([10, 20, 30, 40], 50)).toBe(20);
    expect(percentile([10, 20, 30, 40], 95)).toBe(40);
    expect(percentile([40, 10, 30, 20], 99)).toBe(40);
  });
});
