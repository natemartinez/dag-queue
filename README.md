# DAG Queue — Project 1 (Frontend Scaffold)

A deliberately incomplete, runnable slice of a distributed DAG job-queue dashboard. This is roughly **15–20%** of the full specification: it proves the UI seams, telemetry contract, and buffering strategy without implementing the queue engine.

## What exists

- Vite + React + TypeScript dashboard in `frontend/`.
- Typed telemetry contract in `frontend/src/lib/types.ts`.
- SSE client (`EventSource`) plus a deterministic mock source.
- Fixed-capacity ring buffer in a `useRef`, flushed to React state every ~100 ms.
- Deterministic layered DAG layout rendered as SVG.
- Rolling p50/p95/p99 wait curves and worker utilization bars on HTML5 Canvas.
- Worker health grid with heartbeat ages.
- Vitest unit tests for ring-buffer eviction, percentile math, and DAG layout.

## What is deliberately missing (Project 2)

- `backend/` entirely: `db.py`, `dag.py`, `worker.py`, `api.py`.
- SQLite WAL, `BEGIN IMMEDIATE` claiming, leases, batched heartbeats.
- Multi-process workers, crash recovery, exponential backoff, DLQ routing.
- Real 2,000+ jobs/sec ingestion and benchmark harness.
- WebSocket transport (the `TelemetrySource` interface is the seam).
- Custom SSE reconnect/backoff beyond native `EventSource` behavior.
- uPlot integration (Canvas is the default; uPlot was optional if already cached).
- Auth, persistence, routing, responsive/mobile polish, Tailwind.

No SQLite, FastAPI, or worker code exists in this repository. `npm run dev` works with no backend.

## Run

```bash
cd frontend
npm install
npm run dev        # mock telemetry by default
npm run typecheck
npm test           # Vitest, pure logic only (node environment)
npm run build
```

To consume a future backend stream instead of the mock:

```bash
VITE_TELEMETRY_MODE=sse npm run dev
```

`vite.config.ts` proxies `/api` and `/stream` to `http://127.0.0.1:8000`, which is where Project 2's FastAPI service should listen.

## Telemetry contract

SSE frames are JSON `TelemetryEvent` values. Preferred wire format:

```text
event: telemetry
data: {"type":"wait","at":1730000000000,"waitMs":42}

event: telemetry
data: {"type":"node","at":1730000000000,"nodeId":"validate","state":"running","attempts":1}
```

The client also accepts default `message` events. Unknown or malformed payloads are dropped.

Event shapes (see `frontend/src/lib/types.ts`):

| Type | Payload |
| --- | --- |
| `dag` | `{ at, nodes: Array<{ id, deps }> }` |
| `node` | `{ at, nodeId, state, attempts }` |
| `worker` | `{ at, workerId, pid, state, jobsCompleted }` |
| `wait` | `{ at, waitMs }` |

Rules:

- Timestamps are epoch milliseconds.
- `dag` replaces the graph definition.
- `node` / `worker` upsert by id.
- Node states: `pending`, `ready`, `running`, `succeeded`, `failed`, `retrying`, `dead_letter`.
- Worker states: `idle`, `busy`, `draining`, `dead`.

## Architecture notes

- **Buffering:** `useTelemetryBuffer` pushes events into a 10,000-slot `RingBuffer` held in a ref. Every 100 ms it drains the batch, folds node/worker state, keeps the last 512 wait samples, and calls `setSnapshot` exactly once.
- **DAG layout:** `layoutDag` computes longest-path layers with Kahn topological ordering. Unknown dependencies, duplicates, and cycles throw; rows are sorted for deterministic coordinates.
- **Percentiles:** nearest-rank over a sorted copy. Empty windows return zeros with `count: 0`.
- **Latency chart:** Canvas 2D, last ~120 snapshots, drawn on each snapshot (~10 Hz). Worker state bars share the canvas.
- **Mock source:** seeded PRNG, one scripted node transition, one wait sample, and one worker update per ~50 ms tick.

## Handoff to Project 2

Keep the event shapes above stable. If the backend needs a different envelope, update `frontend/src/lib/types.ts`, the SSE parsing in `sseSource.ts`, and this table together.
