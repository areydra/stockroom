import type { SortField, SortOrder, SortValue } from "@/types/product.types";

export const API_BASE_URL = "https://dummyjson.com";
export const PAGE_SIZE = 12;
export const SEARCH_DEBOUNCE_MS = 300;
export const SIMULATED_FAILURE_RATE = 0.2;
export const TOAST_ERROR_MS = 8000;
export const TOAST_SUCCESS_MS = 4000;
export const CATEGORY_MENU_MAX_HEIGHT = 320;
export const CATEGORY_DRAWER_LIST_MAX_HEIGHT = 250;
export const SKU_PATTERN = /^SKU-[A-Z]{3}-[0-9]{4}$/;
export const SESSION_PRODUCT_SKU_PATTERN = /^[A-Z]{3}-[A-Z]{3}-[A-Z]{3}-[0-9]{3}$/;
export const PRODUCT_DRAFT_STORAGE_KEY = "stockroom.product-draft.v1";
export const PRODUCT_DRAFT_SCHEMA_VERSION = 1;
export const PENDING_CREATE_MAX_AGE_MS = 5000;

export type SortOption = {
  value: SortValue | null;
  label: string;
  sortBy: SortField | null;
  order: SortOrder | null;
};

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: null, label: "Default", sortBy: null, order: null },
  { value: "price_asc", label: "Price: low → high", sortBy: "price", order: "asc" },
  { value: "price_desc", label: "Price: high → low", sortBy: "price", order: "desc" },
  { value: "title_asc", label: "Name: A → Z", sortBy: "title", order: "asc" },
  { value: "title_desc", label: "Name: Z → A", sortBy: "title", order: "desc" },
];
