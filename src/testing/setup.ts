import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

import "@testing-library/jest-dom/vitest";

import { resetRequestLog } from "./msw/handlers";
import { server } from "./msw/server";

const SETTLE_TIMEOUT_MS = 1000;
const originalFetch = globalThis.fetch;

let interceptedFetch: typeof fetch = originalFetch;
let inFlightRequests = 0;
const settleWaiters: (() => void)[] = [];

function notifySettled(): void {
  if (inFlightRequests > 0) return;
  for (const resolve of settleWaiters.splice(0)) resolve();
}

function trackFetch(): void {
  interceptedFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    inFlightRequests += 1;
    try {
      return await interceptedFetch(input, init);
    } finally {
      inFlightRequests = Math.max(0, inFlightRequests - 1);
      notifySettled();
    }
  };
}

async function waitForInFlightRequests(deadline: number): Promise<void> {
  const remaining = deadline - Date.now();
  if (inFlightRequests === 0 || remaining <= 0) return;

  await new Promise<void>((resolve) => {
    const finish = (): void => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      const index = settleWaiters.indexOf(finish);
      if (index >= 0) settleWaiters.splice(index, 1);
      resolve();
    }, remaining);
    settleWaiters.push(finish);
  });
}

async function settleInFlightRequests(): Promise<void> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let idleTurns = 0;

  while (idleTurns < 2) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    if (inFlightRequests === 0) {
      idleTurns += 1;
      continue;
    }
    idleTurns = 0;
    if (Date.now() >= deadline) return;
    await waitForInFlightRequests(deadline);
    if (Date.now() >= deadline) return;
  }
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  trackFetch();
});

beforeEach(() => {
  resetRequestLog();
});

afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  try {
    await settleInFlightRequests();
  } finally {
    server.resetHandlers();
    resetRequestLog();
  }
});

afterAll(() => {
  globalThis.fetch = originalFetch;
  server.close();
});

if (typeof HTMLDialogElement !== "undefined") {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}
