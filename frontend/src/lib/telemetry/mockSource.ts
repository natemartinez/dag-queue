import { createSeededRandom, DAG_FIXTURE, WORKER_FIXTURE } from "../fixtures";
import type { NodeState, TelemetryEvent, WorkerState } from "../types";
import type { TelemetryListener, TelemetrySource } from "./source";

export interface MockTelemetrySourceOptions {
  intervalMs?: number;
  now?: () => number;
  seed?: number;
}

const NODE_PHASES: NodeState[] = ["ready", "running", "running", "succeeded", "pending"];

export function createMockTelemetrySource(
  options: MockTelemetrySourceOptions = {},
): TelemetrySource {
  const intervalMs = options.intervalMs ?? 50;
  const now = options.now ?? (() => Date.now());

  return {
    start(onEvent: TelemetryListener) {
      const random = createSeededRandom(options.seed ?? 42);
      const completions = WORKER_FIXTURE.map((_, index) => index * 7);
      let tick = 0;

      const emit = (event: TelemetryEvent) => onEvent(event);

      emit({
        type: "dag",
        at: now(),
        nodes: DAG_FIXTURE.map((node) => ({ id: node.id, deps: [...node.deps] })),
      });

      WORKER_FIXTURE.forEach((worker, index) => {
        emit({
          type: "worker",
          at: now(),
          workerId: worker.id,
          pid: worker.pid,
          state: index === 0 ? "busy" : "idle",
          jobsCompleted: completions[index],
        });
      });

      const timer = setInterval(() => {
        tick += 1;

        const node = DAG_FIXTURE[tick % DAG_FIXTURE.length];
        const phase = Math.floor(tick / DAG_FIXTURE.length) % NODE_PHASES.length;
        const attempts = Math.max(1, Math.floor(tick / DAG_FIXTURE.length) % 3);

        emit({
          type: "node",
          at: now(),
          nodeId: node.id,
          state: NODE_PHASES[phase],
          attempts,
        });

        const spike = tick % 37 === 0 ? 260 : 0;
        emit({
          type: "wait",
          at: now(),
          waitMs: Math.round(12 + random() * 140 + spike),
        });

        const workerIndex = tick % WORKER_FIXTURE.length;
        const worker = WORKER_FIXTURE[workerIndex];
        const workerState: WorkerState =
          tick % 211 === 0 ? "dead" : random() > 0.35 ? "busy" : "idle";
        if (workerState === "busy") {
          completions[workerIndex] += 1;
        }

        emit({
          type: "worker",
          at: now(),
          workerId: worker.id,
          pid: worker.pid,
          state: workerState,
          jobsCompleted: completions[workerIndex],
        });
      }, intervalMs);

      return () => clearInterval(timer);
    },
  };
}
