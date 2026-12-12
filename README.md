# DAG Queue

A deliberately incomplete, runnable slice of a distributed DAG job-queue dashboard.

## What exists

- Vite + React + TypeScript dashboard in `frontend/`.
- Typed telemetry contract in `frontend/src/lib/types.ts`.
- SSE client (`EventSource`) plus a deterministic mock source.
- Fixed-capacity ring buffer in a `useRef`, flushed to React state every ~100 ms.
- Deterministic layered DAG layout rendered as SVG.
- Rolling p50/p95/p99 wait curves and worker utilization bars on HTML5 Canvas.
- Worker health grid with heartbeat ages.
- Vitest unit tests for ring-buffer eviction, percentile math, and DAG layout.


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

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
