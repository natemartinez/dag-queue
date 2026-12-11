export type NodeState =
  | "pending"
  | "ready"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "dead_letter";

export type WorkerState = "idle" | "busy" | "draining" | "dead";

export type TelemetryEvent =
  | { type: "dag"; at: number; nodes: Array<{ id: string; deps: string[] }> }
  | {
      type: "node";
      at: number;
      nodeId: string;
      state: NodeState;
      attempts: number;
    }
  | {
      type: "worker";
      at: number;
      workerId: string;
      pid: number;
      state: WorkerState;
      jobsCompleted: number;
    }
  | { type: "wait"; at: number; waitMs: number };

export interface NodeSnapshot {
  id: string;
  deps: string[];
  state: NodeState;
  attempts: number;
}

export interface WorkerSnapshot {
  id: string;
  pid: number;
  state: WorkerState;
  jobsCompleted: number;
  lastSeenAt: number;
}

export interface LatencySnapshot {
  p50: number;
  p95: number;
  p99: number;
  count: number;
}

export interface DashboardSnapshot {
  at: number;
  nodes: Record<string, NodeSnapshot>;
  workers: Record<string, WorkerSnapshot>;
  latency: LatencySnapshot;
  throughputPerSec: number;
}

export interface DagNodeDefinition {
  id: string;
  deps: string[];
}
