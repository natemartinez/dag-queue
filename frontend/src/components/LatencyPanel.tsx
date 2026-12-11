import { useEffect, useRef } from "react";
import type { LatencySnapshot, WorkerSnapshot } from "../lib/types";
import styles from "./LatencyPanel.module.css";

const MAX_POINTS = 120;
const BARS_HEIGHT = 30;
const SERIES_COLORS = {
  p50: "#3ecf8e",
  p95: "#f5b942",
  p99: "#ff5d6c",
} as const;

type SeriesKey = keyof typeof SERIES_COLORS;

interface LatencyPanelProps {
  latency: LatencySnapshot;
  workers: WorkerSnapshot[];
}

function formatMs(value: number, count: number): string {
  return count === 0 ? "—" : `${Math.round(value)} ms`;
}

export function LatencyPanel({ latency, workers }: LatencyPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<LatencySnapshot[]>([]);

  useEffect(() => {
    historyRef.current = [...historyRef.current, latency].slice(-MAX_POINTS);
    const history = historyRef.current;

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    const width = canvas.clientWidth || 800;
    const height = canvas.clientHeight || 240;
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    const chartHeight = Math.max(40, height - BARS_HEIGHT - 10);
    const maxValue =
      Math.max(100, ...history.flatMap((point) => [point.p95, point.p99])) * 1.12;

    context.lineWidth = 1;
    context.strokeStyle = "rgba(255, 255, 255, 0.07)";
    context.fillStyle = "rgba(138, 160, 182, 0.85)";
    context.font = "10px 'Inter', system-ui, sans-serif";
    context.textBaseline = "middle";

    for (let step = 0; step <= 4; step += 1) {
      const y = (chartHeight / 4) * step;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();

      const label = Math.round(maxValue - (maxValue / 4) * step);
      context.fillText(`${label}`, 2, Math.min(chartHeight - 6, Math.max(6, y + 8)));
    }

    const drawSeries = (key: SeriesKey) => {
      context.beginPath();
      history.forEach((point, index) => {
        const x = history.length === 1 ? 0 : (index / (history.length - 1)) * width;
        const y = chartHeight - (point[key] / maxValue) * chartHeight;
        if (index === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      });
      context.strokeStyle = SERIES_COLORS[key];
      context.lineWidth = 2;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.stroke();
    };

    drawSeries("p50");
    drawSeries("p95");
    drawSeries("p99");

    const barTop = chartHeight + 8;
    const total = Math.max(1, workers.length);
    const gap = 4;
    const barWidth = Math.max(6, (width - gap * (total - 1)) / total);

    workers.forEach((worker, index) => {
      const x = index * (barWidth + gap);
      const fill =
        worker.state === "dead"
          ? "rgba(255, 47, 79, 0.85)"
          : worker.state === "busy"
            ? "rgba(245, 185, 66, 0.9)"
            : worker.state === "draining"
              ? "rgba(196, 125, 255, 0.85)"
              : "rgba(63, 140, 255, 0.55)";
      const barHeight =
        worker.state === "dead"
          ? 5
          : worker.state === "busy"
            ? BARS_HEIGHT - 6
            : BARS_HEIGHT - 14;

      context.fillStyle = fill;
      context.fillRect(x, barTop + (BARS_HEIGHT - barHeight), barWidth, barHeight);

      context.fillStyle = "rgba(138, 160, 182, 0.8)";
      context.font = "9px 'Inter', system-ui, sans-serif";
      context.fillText(worker.id.replace("worker-", "w"), x + 2, barTop + BARS_HEIGHT + 8);
    });
  }, [latency, workers]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.legend}>
        {(Object.keys(SERIES_COLORS) as SeriesKey[]).map((key) => (
          <span key={key} className={styles.legendItem}>
            <i style={{ background: SERIES_COLORS[key] }} />
            {key}
            <strong>{formatMs(latency[key], latency.count)}</strong>
          </span>
        ))}
        <span className={styles.samples}>{latency.count} samples / window</span>
      </div>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label="Rolling p50, p95, and p99 queue wait latency with worker utilization bars"
      />
    </div>
  );
}
