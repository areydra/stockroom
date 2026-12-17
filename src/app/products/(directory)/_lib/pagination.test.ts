import { describe, expect, it } from "vitest";

import {
  buildPageWindow,
  formatRangeLabel,
  getRange,
  getTotalPages,
  isNextDisabled,
  isPreviousDisabled,
} from "./pagination";

describe("getTotalPages", () => {
  it("uses the fixed page size of 12", () => {
    expect(getTotalPages(194)).toBe(17);
    expect(getTotalPages(12)).toBe(1);
    expect(getTotalPages(13)).toBe(2);
  });

  it("is always at least one page, even with zero results", () => {
    expect(getTotalPages(0)).toBe(1);
  });
});

describe("getRange", () => {
  it("computes one-based start and end", () => {
    expect(getRange(1, 194)).toEqual({ start: 1, end: 12 });
    expect(getRange(2, 194)).toEqual({ start: 13, end: 24 });
    expect(getRange(17, 194)).toEqual({ start: 193, end: 194 });
  });

  it("is 0-0 for zero results", () => {
    expect(getRange(1, 0)).toEqual({ start: 0, end: 0 });
  });
});

describe("formatRangeLabel", () => {
  it("uses an en dash between start and end", () => {
    expect(formatRangeLabel(1, 194)).toBe("1–12 of 194");
    expect(formatRangeLabel(17, 194)).toBe("193–194 of 194");
  });

  it("reads 0–0 of 0 for zero results", () => {
    expect(formatRangeLabel(1, 0)).toBe("0–0 of 0");
  });
});

describe("buildPageWindow", () => {
  it("lists every page when there are five pages or fewer", () => {
    expect(buildPageWindow(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageWindow(1, 1)).toEqual([1]);
  });

  it("shows 1 2 3 ... 17 for page 1 of 17", () => {
    expect(buildPageWindow(1, 17)).toEqual([1, 2, 3, "ellipsis", 17]);
  });

  it("shows 1 ... 4 5 6 ... 17 for page 5 of 17", () => {
    expect(buildPageWindow(5, 17)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 17]);
  });

  it("shows 1 ... 15 16 17 for the last page of 17", () => {
    expect(buildPageWindow(17, 17)).toEqual([1, "ellipsis", 15, 16, 17]);
  });

  it("shows 1 2 3 ... 17 for page 2 of 17", () => {
    expect(buildPageWindow(2, 17)).toEqual([1, 2, 3, "ellipsis", 17]);
  });
});

describe("isPreviousDisabled", () => {
  it("is disabled on page 1 and enabled after", () => {
    expect(isPreviousDisabled(1)).toBe(true);
    expect(isPreviousDisabled(2)).toBe(false);
  });
});

describe("isNextDisabled", () => {
  it("is disabled on the last page and enabled before", () => {
    expect(isNextDisabled(1, 17)).toBe(false);
    expect(isNextDisabled(17, 17)).toBe(true);
  });

  it("is disabled when there are no results", () => {
    expect(isNextDisabled(1, 1)).toBe(true);
  });
});
