import { describe, expect, it } from "vitest";

import type { FiltersState } from "@/types/product.types";

import {
  clearFilters,
  clampPage,
  filtersReducer,
  hydrateFromUrl,
  selectFilterPage,
  selectFilters,
  setCategory,
  setPage,
  setSearch,
  setSort,
} from "./filters-slice";

const initial: FiltersState = { search: "", category: null, sort: null, page: 1 };
const populated: FiltersState = {
  search: "phone",
  category: "smartphones",
  sort: "price_desc",
  page: 3,
};

describe("filtersReducer", () => {
  it("starts with the default filters", () => {
    expect(filtersReducer(undefined, { type: "unknown" })).toEqual(initial);
  });

  it("trims the search value and resets the page to 1", () => {
    expect(filtersReducer(populated, setSearch("  tablet  "))).toEqual({
      ...populated,
      search: "tablet",
      page: 1,
    });
    expect(filtersReducer(populated, setSearch(""))).toEqual({
      ...populated,
      search: "",
      page: 1,
    });
  });

  it("resets the page only when the category changes", () => {
    expect(filtersReducer(populated, setCategory("laptops"))).toEqual({
      ...populated,
      category: "laptops",
      page: 1,
    });
    expect(filtersReducer(populated, setCategory("smartphones"))).toBe(populated);
  });

  it("accepts null for all categories and resets the page", () => {
    expect(filtersReducer(populated, setCategory(null))).toEqual({
      ...populated,
      category: null,
      page: 1,
    });
  });

  it("keeps the page when the sort changes and ignores the same value", () => {
    expect(filtersReducer(populated, setSort("title_asc"))).toEqual({
      ...populated,
      sort: "title_asc",
    });
    expect(filtersReducer(populated, setSort("price_desc"))).toBe(populated);
    expect(filtersReducer(populated, setSort(null))).toEqual({ ...populated, sort: null });
  });

  it("accepts only positive integer pages", () => {
    expect(filtersReducer(populated, setPage(4)).page).toBe(4);
    expect(filtersReducer(populated, setPage(0))).toBe(populated);
    expect(filtersReducer(populated, setPage(-2))).toBe(populated);
    expect(filtersReducer(populated, setPage(1.5))).toBe(populated);
  });

  it("clamps the page down only when it is above the allowed page", () => {
    expect(filtersReducer({ ...populated, page: 5 }, clampPage(3)).page).toBe(3);
    const lowerState: FiltersState = { ...populated, page: 2 };
    expect(filtersReducer(lowerState, clampPage(3))).toBe(lowerState);
    expect(filtersReducer(populated, clampPage(0)).page).toBe(1);
    expect(filtersReducer(populated, clampPage(-5)).page).toBe(1);
  });

  it("clears every filter back to the initial state", () => {
    expect(filtersReducer(populated, clearFilters())).toEqual(initial);
  });

  it("hydrates from the URL when the values differ", () => {
    expect(filtersReducer(initial, hydrateFromUrl({ ...populated }))).toEqual(populated);
  });

  it("is a no-op when hydrating values that already match", () => {
    expect(filtersReducer(populated, hydrateFromUrl({ ...populated }))).toBe(populated);
  });
});

describe("filters selectors", () => {
  it("select the whole filters slice and its page", () => {
    const root = { filters: populated, ui: { viewMode: "table" as const } };

    expect(selectFilters(root)).toBe(populated);
    expect(selectFilterPage(root)).toBe(3);
  });
});
