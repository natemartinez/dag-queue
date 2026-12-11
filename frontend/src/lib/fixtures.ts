import type { DagNodeDefinition } from "./types";

export const DAG_FIXTURE: DagNodeDefinition[] = [
  { id: "ingest", deps: [] },
  { id: "validate", deps: ["ingest"] },
  { id: "enrich", deps: ["ingest"] },
  { id: "score", deps: ["validate", "enrich"] },
  { id: "persist", deps: ["score"] },
  { id: "notify", deps: ["persist"] },
  { id: "audit", deps: ["persist"] },
];

export const WORKER_FIXTURE = [
  { id: "worker-1", pid: 4101 },
  { id: "worker-2", pid: 4102 },
  { id: "worker-3", pid: 4103 },
  { id: "worker-4", pid: 4104 },
];

export function createSeededRandom(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
