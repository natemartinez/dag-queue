import type { TelemetryEvent } from "../types";
import type { TelemetryListener, TelemetrySource } from "./source";

const EVENT_TYPES = new Set(["dag", "node", "worker", "wait"]);

function isTelemetryEvent(value: unknown): value is TelemetryEvent {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const type = (value as { type?: unknown }).type;
  return typeof type === "string" && EVENT_TYPES.has(type);
}

function parseEvent(data: string): TelemetryEvent | null {
  try {
    const parsed: unknown = JSON.parse(data);
    return isTelemetryEvent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function createSseSource(url = "/stream"): TelemetrySource {
  return {
    start(onEvent: TelemetryListener) {
      const source = new EventSource(url);

      const handleMessage = (message: MessageEvent<string>) => {
        const event = parseEvent(message.data);
        if (event) {
          onEvent(event);
        }
      };

      source.addEventListener("telemetry", handleMessage as EventListener);
      source.addEventListener("message", handleMessage as EventListener);

      // Reconnect/backoff is deliberately delegated to the browser for now.
      return () => {
        source.removeEventListener("telemetry", handleMessage as EventListener);
        source.removeEventListener("message", handleMessage as EventListener);
        source.close();
      };
    },
  };
}
