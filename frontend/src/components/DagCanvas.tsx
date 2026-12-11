import { useMemo, useState } from "react";
import { NODE_HEIGHT, NODE_WIDTH, layoutDag } from "../lib/dagLayout";
import type { NodeSnapshot } from "../lib/types";
import styles from "./DagCanvas.module.css";

const PADDING = 18;

interface DagCanvasProps {
  nodes: NodeSnapshot[];
}

export function DagCanvas({ nodes }: DagCanvasProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const layout = useMemo(
    () => layoutDag(nodes.map((node) => ({ id: node.id, deps: node.deps }))),
    [nodes],
  );

  if (nodes.length === 0) {
    return <div className={styles.empty}>Waiting for the first DAG event…</div>;
  }

  const selected = selectedId ? nodes.find((node) => node.id === selectedId) : undefined;

  return (
    <div className={styles.wrapper}>
      <svg
        className={styles.canvas}
        viewBox={`0 0 ${layout.width + PADDING * 2} ${layout.height + PADDING * 2}`}
        role="img"
        aria-label="DAG workflow nodes and dependencies"
      >
        <defs>
          <marker id="dag-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 z" className={styles.arrowHead} />
          </marker>
        </defs>

        <g transform={`translate(${PADDING}, ${PADDING})`}>
          {layout.edges.map((edge) => {
            const from = layout.positions[edge.from];
            const to = layout.positions[edge.to];
            if (!from || !to) {
              return null;
            }
            const x1 = from.x + NODE_WIDTH;
            const y1 = from.y + NODE_HEIGHT / 2;
            const x2 = to.x - 8;
            const y2 = to.y + NODE_HEIGHT / 2;
            const curve = Math.max(36, (x2 - x1) / 2);

            return (
              <path
                key={`${edge.from}->${edge.to}`}
                className={styles.edge}
                d={`M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`}
                markerEnd="url(#dag-arrow)"
              />
            );
          })}

          {nodes.map((node) => {
            const position = layout.positions[node.id];
            if (!position) {
              return null;
            }

            return (
              <g
                key={node.id}
                className={`${styles.node} ${styles[node.state]} ${selectedId === node.id ? styles.selected : ""}`}
                transform={`translate(${position.x}, ${position.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={selectedId === node.id}
                onClick={() => setSelectedId((current) => (current === node.id ? null : node.id))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedId((current) => (current === node.id ? null : node.id));
                  }
                }}
              >
                <rect width={NODE_WIDTH} height={NODE_HEIGHT} rx={12} />
                <text x={12} y={25} className={styles.nodeLabel}>
                  {node.id}
                </text>
                <text x={12} y={45} className={styles.nodeMeta}>
                  {node.state.replace("_", " ")}
                </text>
                <text x={NODE_WIDTH - 12} y={25} textAnchor="end" className={styles.attempts}>
                  ×{node.attempts}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <div className={styles.detail}>
        {selected ? (
          <>
            <strong>{selected.id}</strong>
            <span>state: {selected.state}</span>
            <span>attempts: {selected.attempts}</span>
            <span>deps: {selected.deps.length === 0 ? "root" : selected.deps.join(", ")}</span>
          </>
        ) : (
          <span>Select a node to inspect its lease state.</span>
        )}
      </div>
    </div>
  );
}
