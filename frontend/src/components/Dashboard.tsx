import { useMemo } from "react";
import { createMockTelemetrySource } from "../lib/telemetry/mockSource";
import { createSseSource } from "../lib/telemetry/sseSource";
import type { TelemetrySource } from "../lib/telemetry/source";
import { useTelemetryBuffer } from "../lib/telemetry/useTelemetryBuffer";
import { DagCanvas } from "./DagCanvas";
import { LatencyPanel } from "./LatencyPanel";
import { WorkerHealthGrid } from "./WorkerHealthGrid";
import styles from "./Dashboard.module.css";

export function Dashboard() {
  const mode = (import.meta.env.VITE_TELEMETRY_MODE as string | undefined) ?? "mock";

  const source = useMemo<TelemetrySource>(
    () => (mode === "sse" ? createSseSource() : createMockTelemetrySource()),
    [mode],
  );

  const snapshot = useTelemetryBuffer(source);
  const nodes = Object.values(snapshot.nodes);
  const workers = Object.values(snapshot.workers);
  const activeWorkers = workers.filter((worker) => worker.state !== "dead").length;
  const succeeded = nodes.filter((node) => node.state === "succeeded").length;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Project 1 · frontend scaffold</p>
          <h1 className={styles.title}>DAG Queue Telemetry</h1>
          <p className={styles.subtitle}>
            Mock-driven dashboard. Backend engine is deliberately out of scope.
          </p>
        </div>
        <div className={styles.headerMeta}>
          <span className={styles.modeChip}>source: {mode}</span>
          <span className={styles.updated}>updated {snapshot.at === 0 ? "—" : new Date(snapshot.at).toLocaleTimeString()}</span>
        </div>
      </header>

      <section className={styles.stats}>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Throughput</span>
          <strong className={styles.statValue}>{snapshot.throughputPerSec}</strong>
          <span className={styles.statUnit}>jobs/s (mock)</span>
        </article>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Active workers</span>
          <strong className={styles.statValue}>{activeWorkers}</strong>
          <span className={styles.statUnit}>{workers.length} known</span>
        </article>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>Nodes succeeded</span>
          <strong className={styles.statValue}>
            {succeeded}
            <span className={styles.statDivider}>/</span>
            {nodes.length}
          </strong>
          <span className={styles.statUnit}>current graph</span>
        </article>
        <article className={styles.statCard}>
          <span className={styles.statLabel}>p95 wait</span>
          <strong className={styles.statValue}>{snapshot.latency.count === 0 ? "—" : snapshot.latency.p95}</strong>
          <span className={styles.statUnit}>ms · {snapshot.latency.count} samples</span>
        </article>
      </section>

      <main className={styles.grid}>
        <section className={`${styles.panel} ${styles.dagPanel}`}>
          <div className={styles.panelHeading}>
            <h2>Workflow</h2>
            <span>click a node for details</span>
          </div>
          <DagCanvas nodes={nodes} />
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <h2>Worker health</h2>
            <span>heartbeat age</span>
          </div>
          <WorkerHealthGrid workers={workers} />
        </section>

        <section className={`${styles.panel} ${styles.latencyPanel}`}>
          <div className={styles.panelHeading}>
            <h2>Queue wait latency</h2>
            <span>nearest-rank percentiles</span>
          </div>
          <LatencyPanel latency={snapshot.latency} workers={workers} />
        </section>
      </main>
    </div>
  );
}
