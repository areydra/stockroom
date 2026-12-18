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

async function waitForInFlightRequests(): Promise<void> {
  if (inFlightRequests === 0) return;

  await new Promise<void>((resolve) => {
    const finish = (): void => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      settleWaiters.splice(settleWaiters.indexOf(finish), 1);
      resolve();
    }, SETTLE_TIMEOUT_MS);
    settleWaiters.push(finish);
  });
}

async function settleInFlightRequests(): Promise<void> {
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
    await waitForInFlightRequests();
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
  await settleInFlightRequests();
  server.resetHandlers();
  resetRequestLog();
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
