import { describe, expect, it } from "vitest";
import { RingBuffer } from "../ringBuffer";

describe("RingBuffer", () => {
  it("preserves insertion order below capacity", () => {
    const buffer = new RingBuffer<number>(4);
    buffer.push(1);
    buffer.push(2);
    buffer.push(3);

    expect(buffer.size).toBe(3);
    expect(buffer.drain()).toEqual([1, 2, 3]);
    expect(buffer.size).toBe(0);
  });

  it("evicts the oldest items when full", () => {
    const buffer = new RingBuffer<number>(3);
    [1, 2, 3, 4, 5].forEach((value) => buffer.push(value));

    expect(buffer.size).toBe(3);
    expect(buffer.drain()).toEqual([3, 4, 5]);
  });

  it("drains and clears without losing ordering after a wrap", () => {
    const buffer = new RingBuffer<string>(3);
    buffer.push("a");
    buffer.push("b");
    buffer.push("c");
    buffer.push("d");

    expect(buffer.drain()).toEqual(["b", "c", "d"]);
    expect(buffer.drain()).toEqual([]);

    buffer.push("e");
    expect(buffer.drain()).toEqual(["e"]);
  });

  it("rejects invalid capacities", () => {
    expect(() => new RingBuffer<number>(0)).toThrow();
    expect(() => new RingBuffer<number>(-2)).toThrow();
  });
});
