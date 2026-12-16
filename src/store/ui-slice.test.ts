import { describe, expect, it } from "vitest";

import { selectViewMode, setViewMode, uiReducer } from "./ui-slice";

describe("uiReducer", () => {
  it("starts in table view mode", () => {
    expect(uiReducer(undefined, { type: "unknown" })).toEqual({ viewMode: "table" });
  });

  it("switches the view mode and keeps the state identical for the same value", () => {
    expect(uiReducer({ viewMode: "table" }, setViewMode("cards"))).toEqual({ viewMode: "cards" });
    const state = { viewMode: "cards" as const };
    expect(uiReducer(state, setViewMode("cards"))).toBe(state);
  });
});

describe("selectViewMode", () => {
  it("reads only the ui slice", () => {
    expect(selectViewMode({ ui: { viewMode: "cards" } })).toBe("cards");
  });
});
