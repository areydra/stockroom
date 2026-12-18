import { describe, expect, it, vi } from "vitest";

import {
  drawMutationFailure,
  normalizeApiError,
  simulateSessionMutation,
} from "./simulated-failure";

describe("drawMutationFailure", () => {
  it("rejects only when the draw is below 0.2", () => {
    expect(drawMutationFailure(() => 0.199)).toBe(true);
    expect(drawMutationFailure(() => 0)).toBe(true);
    expect(drawMutationFailure(() => 0.2)).toBe(false);
    expect(drawMutationFailure(() => 0.99)).toBe(false);
  });
});

describe("simulateSessionMutation", () => {
  it("draws once and rejects with a simulated ApiError below 0.2", async () => {
    const random = vi.fn(() => 0.1);

    await expect(simulateSessionMutation({ id: -1 }, random)).rejects.toEqual({
      kind: "simulated",
    });
    expect(random).toHaveBeenCalledTimes(1);
  });

  it("resolves the value on a microtask when the draw passes", async () => {
    const random = vi.fn(() => 0.9);

    await expect(simulateSessionMutation({ id: -1 }, random)).resolves.toEqual({ id: -1 });
    expect(random).toHaveBeenCalledTimes(1);
  });
});

describe("normalizeApiError", () => {
  it("keeps an http failure and lifts the API message when it is a string", () => {
    expect(normalizeApiError({ status: 500, data: { message: "Server unavailable" } })).toEqual({
      kind: "http",
      status: 500,
      message: "Server unavailable",
    });
    expect(normalizeApiError({ status: 404, data: { message: 42 } })).toEqual({
      kind: "http",
      status: 404,
    });
  });

  it("handles every documented non-2xx status", () => {
    for (const status of [400, 401, 404, 429, 500, 502, 503, 504]) {
      expect(normalizeApiError({ status, data: {} })).toEqual({ kind: "http", status });
    }
  });

  it("normalises fetch failures, timeouts and thrown errors as network errors", () => {
    expect(normalizeApiError({ status: "FETCH_ERROR", error: "Failed to fetch" })).toEqual({
      kind: "network",
      message: "Failed to fetch",
    });
    expect(normalizeApiError({ status: "TIMEOUT", error: "Request timed out" })).toEqual({
      kind: "network",
      message: "Request timed out",
    });
    expect(normalizeApiError(new Error("socket closed"))).toEqual({
      kind: "network",
      message: "socket closed",
    });
  });

  it("passes typed simulated, http and network errors through", () => {
    expect(normalizeApiError({ kind: "simulated" })).toEqual({ kind: "simulated" });
    expect(normalizeApiError({ kind: "simulated", message: "Simulated network failure" })).toEqual({
      kind: "simulated",
      message: "Simulated network failure",
    });
    expect(normalizeApiError({ kind: "http", status: 503 })).toEqual({ kind: "http", status: 503 });
    expect(normalizeApiError({ kind: "network" })).toEqual({ kind: "network" });
  });

  it("keeps messages on typed http and network errors", () => {
    expect(normalizeApiError({ kind: "http", status: 503, message: "Unavailable" })).toEqual({
      kind: "http",
      status: 503,
      message: "Unavailable",
    });
    expect(normalizeApiError({ kind: "network", message: "Offline" })).toEqual({
      kind: "network",
      message: "Offline",
    });
  });

  it("handles fetch statuses without an error message and parsing failures with one", () => {
    expect(normalizeApiError({ status: "FETCH_ERROR" })).toEqual({ kind: "network" });
    expect(normalizeApiError({ status: "TIMEOUT" })).toEqual({ kind: "network" });
    expect(normalizeApiError({ status: "PARSING_ERROR", error: "Unexpected token" })).toEqual({
      kind: "network",
      message: "Unexpected token",
    });
  });

  it("falls back to a network error for anything unrecognised", () => {
    expect(normalizeApiError("boom")).toEqual({ kind: "network" });
    expect(normalizeApiError(null)).toEqual({ kind: "network" });
    expect(normalizeApiError({})).toEqual({ kind: "network" });
  });
});
