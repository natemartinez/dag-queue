import { useEffect, useRef, useState } from "react";
import { latencySnapshot } from "../percentiles";
import { RingBuffer } from "../ringBuffer";
import type {
  DagNodeDefinition,
  DashboardSnapshot,
  NodeSnapshot,
  TelemetryEvent,
  WorkerSnapshot,
} from "../types";
import type { TelemetrySource } from "./source";

const EVENT_CAPACITY = 10_000;
const WAIT_CAPACITY = 512;
const DEFAULT_FLUSH_MS = 100;

const EMPTY_SNAPSHOT: DashboardSnapshot = {
  at: 0,
  nodes: {},
  workers: {},
  latency: { p50: 0, p95: 0, p99: 0, count: 0 },
  throughputPerSec: 0,
};

interface Accumulator {
  graph: DagNodeDefinition[];
  nodes: Record<string, NodeSnapshot>;
  workers: Record<string, WorkerSnapshot>;
}

export function useTelemetryBuffer(
  source: TelemetrySource,
  flushMs = DEFAULT_FLUSH_MS,
): DashboardSnapshot {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(EMPTY_SNAPSHOT);
  const eventsRef = useRef(new RingBuffer<TelemetryEvent>(EVENT_CAPACITY));
  const waitsRef = useRef(new RingBuffer<number>(WAIT_CAPACITY));
  const accumulatorRef = useRef<Accumulator>({ graph: [], nodes: {}, workers: {} });

  useEffect(() => {
    const events = eventsRef.current;
    const waits = waitsRef.current;
    const accumulator = accumulatorRef.current;

    const stop = source.start((event) => {
      events.push(event);
    });

    const timer = setInterval(() => {
      const batch = events.drain();
      if (batch.length === 0) {
        return;
      }

      let waitCount = 0;

      for (const event of batch) {
        switch (event.type) {
          case "dag": {
            const nextNodes: Record<string, NodeSnapshot> = {};
            for (const definition of event.nodes) {
              const previous = accumulator.nodes[definition.id];
              nextNodes[definition.id] = {
                id: definition.id,
                deps: [...definition.deps],
                state: previous?.state ?? "pending",
                attempts: previous?.attempts ?? 0,
              };
            }
            accumulator.graph = event.nodes;
            accumulator.nodes = nextNodes;
            break;
          }
          case "node": {
            const previous = accumulator.nodes[event.nodeId];
            accumulator.nodes[event.nodeId] = {
              id: event.nodeId,
              deps: previous?.deps ?? [],
              state: event.state,
              attempts: event.attempts,
            };
            break;
          }
          case "worker": {
            accumulator.workers[event.workerId] = {
              id: event.workerId,
              pid: event.pid,
              state: event.state,
              jobsCompleted: event.jobsCompleted,
              lastSeenAt: event.at,
            };
            break;
          }
          case "wait": {
            waits.push(event.waitMs);
            waitCount += 1;
            break;
          }
        }
      }

      setSnapshot({
        at: Date.now(),
        nodes: { ...accumulator.nodes },
        workers: { ...accumulator.workers },
        latency: latencySnapshot(waits.toArray()),
        throughputPerSec: Math.round((waitCount * 1000) / flushMs),
      });
    }, flushMs);

    return () => {
      stop();
      clearInterval(timer);
    };
  }, [source, flushMs]);

  return snapshot;
}
