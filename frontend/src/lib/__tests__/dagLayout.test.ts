import { describe, expect, it } from "vitest";
import { GAP_X, GAP_Y, NODE_HEIGHT, NODE_WIDTH, layoutDag } from "../dagLayout";
import type { DagNodeDefinition } from "../types";

const diamond: DagNodeDefinition[] = [
  { id: "a", deps: [] },
  { id: "b", deps: ["a"] },
  { id: "c", deps: ["a"] },
  { id: "d", deps: ["b", "c"] },
];

describe("layoutDag", () => {
  it("assigns longest-path layers for a diamond graph", () => {
    const layout = layoutDag(diamond);

    expect(layout.positions.a.layer).toBe(0);
    expect(layout.positions.b.layer).toBe(1);
    expect(layout.positions.c.layer).toBe(1);
    expect(layout.positions.d.layer).toBe(2);
    expect(layout.positions.a.x).toBe(0);
    expect(layout.positions.b.x).toBe(NODE_WIDTH + GAP_X);
    expect(layout.positions.d.x).toBe(2 * (NODE_WIDTH + GAP_X));
  });

  it("sorts rows deterministically and returns stable output", () => {
    const first = layoutDag(diamond);
    const second = layoutDag(diamond);

    expect(first).toEqual(second);
    expect(first.positions.b.y).toBe(0);
    expect(first.positions.c.y).toBe(NODE_HEIGHT + GAP_Y);
    expect(first.edges).toEqual([
      { from: "a", to: "b" },
      { from: "a", to: "c" },
      { from: "b", to: "d" },
      { from: "c", to: "d" },
    ]);
  });

  it("rejects unknown dependencies", () => {
    expect(() => layoutDag([{ id: "a", deps: ["missing"] }])).toThrow(/unknown node/);
  });

  it("rejects cycles", () => {
    expect(() =>
      layoutDag([
        { id: "a", deps: ["b"] },
        { id: "b", deps: ["a"] },
      ]),
    ).toThrow(/Cycle detected/);
  });

  it("rejects duplicate node ids", () => {
    expect(() =>
      layoutDag([
        { id: "a", deps: [] },
        { id: "a", deps: [] },
      ]),
    ).toThrow(/Duplicate/);
  });

  it("returns an empty layout for no nodes", () => {
    expect(layoutDag([])).toEqual({ positions: {}, edges: [], width: 0, height: 0 });
  });
});
