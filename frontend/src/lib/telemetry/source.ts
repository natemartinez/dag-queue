import type { TelemetryEvent } from "../types";

export type TelemetryListener = (event: TelemetryEvent) => void;

export interface TelemetrySource {
  start(onEvent: TelemetryListener): () => void;
}
