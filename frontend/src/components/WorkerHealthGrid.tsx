import type { WorkerSnapshot } from "../lib/types";
import styles from "./WorkerHealthGrid.module.css";

interface WorkerHealthGridProps {
  workers: WorkerSnapshot[];
}

function formatAge(lastSeenAt: number): string {
  const age = Math.max(0, Date.now() - lastSeenAt);
  if (age < 1000) {
    return `${age} ms ago`;
  }
  return `${(age / 1000).toFixed(1)} s ago`;
}

export function WorkerHealthGrid({ workers }: WorkerHealthGridProps) {
  if (workers.length === 0) {
    return <div className={styles.empty}>Waiting for worker heartbeats…</div>;
  }

  const ordered = [...workers].sort((a, b) => a.id.localeCompare(b.id));

  return (
    <div className={styles.grid}>
      {ordered.map((worker) => (
        <article key={worker.id} className={`${styles.card} ${styles[worker.state]}`}>
          <div className={styles.cardTop}>
            <strong>{worker.id}</strong>
            <span className={styles.state}>{worker.state}</span>
          </div>
          <dl className={styles.meta}>
            <div>
              <dt>pid</dt>
              <dd>{worker.pid}</dd>
            </div>
            <div>
              <dt>done</dt>
              <dd>{worker.jobsCompleted}</dd>
            </div>
          </dl>
          <span className={styles.heartbeat}>{formatAge(worker.lastSeenAt)}</span>
        </article>
      ))}
    </div>
  );
}
