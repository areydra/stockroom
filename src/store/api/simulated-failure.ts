import { SIMULATED_FAILURE_RATE } from "@/constants/inventory";

export type ApiErrorKind = "http" | "network" | "simulated";

export type ApiError =
  | { kind: "http"; status: number; message?: string }
  | { kind: "network"; message?: string }
  | { kind: "simulated"; message?: string };

export function drawMutationFailure(random: () => number = Math.random): boolean {
  return random() < SIMULATED_FAILURE_RATE;
}

export function simulateSessionMutation<T>(
  value: T,
  random: () => number = Math.random,
): Promise<T> {
  if (drawMutationFailure(random)) {
    return Promise.reject({ kind: "simulated" } satisfies ApiError);
  }
  return Promise.resolve().then(() => value);
}

function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false;
  const kind = (value as { kind?: unknown }).kind;
  return kind === "http" || kind === "network" || kind === "simulated";
}

function readMessage(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function normalizeApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    if (error.kind === "http") {
      const message = readMessage(error.message);
      return message === undefined
        ? { kind: "http", status: error.status }
        : { kind: "http", status: error.status, message };
    }
    const message = readMessage(error.message);
    if (error.kind === "network") {
      return message === undefined ? { kind: "network" } : { kind: "network", message };
    }
    return message === undefined ? { kind: "simulated" } : { kind: "simulated", message };
  }

  if (typeof error === "object" && error !== null) {
    const candidate = error as {
      status?: unknown;
      data?: unknown;
      error?: unknown;
      message?: unknown;
    };

    if (typeof candidate.status === "number") {
      let message: string | undefined;
      if (typeof candidate.data === "object" && candidate.data !== null) {
        message = readMessage((candidate.data as { message?: unknown }).message);
      }
      return message === undefined
        ? { kind: "http", status: candidate.status }
        : { kind: "http", status: candidate.status, message };
    }

    if (
      candidate.status === "FETCH_ERROR" ||
      candidate.status === "TIMEOUT" ||
      candidate.status === "PARSING_ERROR"
    ) {
      const message = readMessage(candidate.error);
      return message === undefined ? { kind: "network" } : { kind: "network", message };
    }

    const message = readMessage(candidate.message);
    if (message !== undefined) return { kind: "network", message };
  }

  return { kind: "network" };
}
