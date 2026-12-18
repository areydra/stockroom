// @vitest-environment node
import { describe, expect, it } from "vitest";

import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";

import { setSearch } from "./filters-slice";
import { completeCreate, discardDraft, saveDraft } from "./product-draft-slice";
import { setViewMode } from "./ui-slice";

import { makeStore } from "./index";

import type { ProductDraft } from "./product-draft-slice";

describe("store shape", () => {
  it("has exactly the filters, ui, draft, sessionEdits and api slices with their documented initial state", () => {
    const store = makeStore();
    const state = store.getState();

    expect(Object.keys(state).sort()).toEqual(["api", "draft", "filters", "sessionEdits", "ui"]);
    expect(state.filters).toEqual({ search: "", category: null, sort: null, page: 1 });
    expect(state.ui).toEqual({ viewMode: "table" });
    expect(state.draft).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: false,
    });
    expect(state.sessionEdits).toEqual({ byId: {} });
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
    expect(Object.keys(state).sort()).toEqual(["api", "draft", "filters", "sessionEdits", "ui"]);
  });

  it("wires draft actions into the composed store without touching other slices", () => {
    const store = makeStore();
    const draft: ProductDraft = {
      schemaVersion: 1,
      values: { ...EMPTY_PRODUCT_FORM_VALUES, title: "Store Draft" },
      currentStep: 2,
      savedAt: "2026-12-18T00:00:00.000Z",
    };

    store.dispatch(saveDraft(draft));
    store.dispatch(setSearch("phone"));
    expect(store.getState().draft.savedDraft).toEqual(draft);
    expect(store.getState().draft.sessionLocalCreated).toBe(false);

    store.dispatch(completeCreate());
    const state = store.getState();
    expect(state.draft).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: true,
    });
    expect(state.filters.search).toBe("phone");
    expect(state.ui).toEqual({ viewMode: "table" });
    expect(state.api.queries).toEqual({});

    store.dispatch(discardDraft());
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
  });

  it("creates an independent store per call", () => {
    const first = makeStore();
    const second = makeStore();

    first.dispatch(setSearch("phone"));

    expect(first.getState().filters.search).toBe("phone");
    expect(second.getState().filters.search).toBe("");
  });
});
