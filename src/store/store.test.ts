// @vitest-environment node
import { describe, expect, it } from "vitest";

import { setSearch } from "./filters-slice";
import { setViewMode } from "./ui-slice";

import { makeStore } from "./index";

describe("store shape", () => {
  it("has exactly the filters, ui, draft and api slices with their documented initial state", () => {
    const store = makeStore();
    const state = store.getState();

    expect(Object.keys(state).sort()).toEqual(["api", "draft", "filters", "ui"]);
    expect(state.filters).toEqual({ search: "", category: null, sort: null, page: 1 });
    expect(state.ui).toEqual({ viewMode: "table" });
    expect(state.draft).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: false,
    });
    expect(state.api).toHaveProperty("queries");
    expect(state.api).toHaveProperty("mutations");
  });

  it("updates filters without touching ui or creating duplicate filter state", () => {
    const store = makeStore();

    store.dispatch(setSearch("phone"));
    store.dispatch(setViewMode("cards"));

    const state = store.getState();
    expect(state.filters).toEqual({
      search: "phone",
      category: null,
      sort: null,
      page: 1,
    });
    expect(state.ui).toEqual({ viewMode: "cards" });
    expect(state.api.queries).toEqual({});
    expect(state.api.mutations).toEqual({});
    expect(Object.keys(state).sort()).toEqual(["api", "draft", "filters", "ui"]);
  });

  it("creates an independent store per call", () => {
    const first = makeStore();
    const second = makeStore();

    first.dispatch(setSearch("phone"));

    expect(first.getState().filters.search).toBe("phone");
    expect(second.getState().filters.search).toBe("");
  });
});
