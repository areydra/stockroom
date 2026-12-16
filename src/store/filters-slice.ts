import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { FiltersState, SortValue } from "@/types/product.types";

export type { FiltersState };

export const initialFiltersState: FiltersState = {
  search: "",
  category: null,
  sort: null,
  page: 1,
};

function sameFilters(a: FiltersState, b: FiltersState): boolean {
  return (
    a.search === b.search && a.category === b.category && a.sort === b.sort && a.page === b.page
  );
}

const filtersSlice = createSlice({
  name: "filters",
  initialState: initialFiltersState,
  reducers: {
    hydrateFromUrl(state, action: PayloadAction<FiltersState>) {
      if (sameFilters(state, action.payload)) return;
      state.search = action.payload.search;
      state.category = action.payload.category;
      state.sort = action.payload.sort;
      state.page = Math.max(1, Math.floor(action.payload.page));
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload.trim();
      state.page = 1;
    },
    setCategory(state, action: PayloadAction<string | null>) {
      if (state.category === action.payload) return;
      state.category = action.payload;
      state.page = 1;
    },
    setSort(state, action: PayloadAction<SortValue | null>) {
      if (state.sort === action.payload) return;
      state.sort = action.payload;
    },
    setPage(state, action: PayloadAction<number>) {
      if (!Number.isInteger(action.payload) || action.payload < 1) return;
      state.page = action.payload;
    },
    clampPage(state, action: PayloadAction<number>) {
      const maxPage = Math.max(1, Math.floor(action.payload));
      if (state.page > maxPage) state.page = maxPage;
    },
    clearFilters() {
      return { ...initialFiltersState };
    },
  },
});

export const { hydrateFromUrl, setSearch, setCategory, setSort, setPage, clampPage, clearFilters } =
  filtersSlice.actions;

export const filtersReducer = filtersSlice.reducer;

export function selectFilters(state: { filters: FiltersState }): FiltersState {
  return state.filters;
}

export function selectFilterPage(state: { filters: FiltersState }): number {
  return state.filters.page;
}
