import { describe, expect, it } from "vitest";

import { deriveViewState, getPaginationModel } from "./results-state";

const READY_BASE = {
  isFetching: false,
  isError: false,
  isSuccess: true,
  derivedTotal: 194,
  page: 1,
  totalPages: 17,
};

describe("deriveViewState", () => {
  it("returns loading while fetching, even if an error flag is also set", () => {
    expect(deriveViewState({ ...READY_BASE, isFetching: true, isError: true })).toBe("loading");
  });

  it("returns error when the active query failed and is not fetching", () => {
    expect(deriveViewState({ ...READY_BASE, isSuccess: false, isError: true })).toBe("error");
  });

  it("returns clamped for an out-of-range success, including total 0 on page 2", () => {
    expect(deriveViewState({ ...READY_BASE, page: 3, derivedTotal: 5, totalPages: 1 })).toBe(
      "clamped",
    );
    expect(deriveViewState({ ...READY_BASE, page: 2, derivedTotal: 0, totalPages: 1 })).toBe(
      "clamped",
    );
  });

  it("returns empty for zero results on page 1", () => {
    expect(deriveViewState({ ...READY_BASE, derivedTotal: 0, totalPages: 1 })).toBe("empty");
  });

  it("returns ready for a successful in-range result", () => {
    expect(deriveViewState(READY_BASE)).toBe("ready");
  });

  it("falls back to loading for an idle or unknown query state", () => {
    expect(deriveViewState({ ...READY_BASE, isSuccess: false, derivedTotal: null })).toBe(
      "loading",
    );
  });
});

describe("getPaginationModel", () => {
  const lastCommitted = { page: 2, total: 194 };

  it("returns an enabled model using the current page and derived total when ready", () => {
    expect(
      getPaginationModel({ state: "ready", page: 3, derivedTotal: 194, lastCommitted }),
    ).toEqual({ page: 3, total: 194, disabled: false });
  });

  it("returns disabled 0-0 at page 1 for the empty state", () => {
    expect(getPaginationModel({ state: "empty", page: 4, derivedTotal: 0, lastCommitted })).toEqual(
      { page: 1, total: 0, disabled: true },
    );
  });

  it.each(["loading", "error", "clamped"] as const)(
    "keeps the last committed range disabled while %s",
    (state) => {
      expect(getPaginationModel({ state, page: 3, derivedTotal: null, lastCommitted })).toEqual({
        page: 2,
        total: 194,
        disabled: true,
      });
    },
  );

  it("falls back to 0-0 disabled when there is no committed range yet", () => {
    expect(
      getPaginationModel({ state: "loading", page: 1, derivedTotal: null, lastCommitted: null }),
    ).toEqual({ page: 1, total: 0, disabled: true });
  });
});
