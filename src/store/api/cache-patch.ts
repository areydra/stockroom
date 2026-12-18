import type { AppStore } from "@/store";
import type {
  GetProductsArgs,
  GetProductsByCategoryArgs,
  Product,
  ProductPageResponse,
  SearchProductsArgs,
} from "@/types/product.types";

import { productsApi } from "./products-api";

export type CachePatch = {
  undo: () => void;
};

type ListEndpointName = "getProducts" | "searchProducts" | "getProductsByCategory";

type CachedListEntry = {
  endpointName: ListEndpointName;
  args: unknown;
  data: ProductPageResponse;
};

type RawQueryEntry = {
  endpointName?: unknown;
  originalArgs?: unknown;
  data?: unknown;
};

function isListEndpointName(value: unknown): value is ListEndpointName {
  return value === "getProducts" || value === "searchProducts" || value === "getProductsByCategory";
}

function isProductPageResponse(value: unknown): value is ProductPageResponse {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { products?: unknown; total?: unknown };
  return Array.isArray(candidate.products) && typeof candidate.total === "number";
}

function readCachedListEntries(store: AppStore): CachedListEntry[] {
  const entries = store.getState().api.queries;
  const result: CachedListEntry[] = [];

  for (const query of Object.values(entries)) {
    if (!query) continue;
    const raw = query as unknown as RawQueryEntry;
    if (!isListEndpointName(raw.endpointName)) continue;
    if (!isProductPageResponse(raw.data)) continue;
    result.push({
      endpointName: raw.endpointName,
      args: raw.originalArgs,
      data: raw.data,
    });
  }

  return result;
}

function categorySlugOf(entry: CachedListEntry): string | null {
  if (entry.endpointName !== "getProductsByCategory") return null;
  if (typeof entry.args !== "object" || entry.args === null) return null;
  const slug = (entry.args as { slug?: unknown }).slug;
  return typeof slug === "string" ? slug : null;
}

function dispatchListUpdate(
  store: AppStore,
  entry: CachedListEntry,
  update: (draft: ProductPageResponse) => void,
) {
  switch (entry.endpointName) {
    case "getProducts":
      return store.dispatch(
        productsApi.util.updateQueryData("getProducts", entry.args as GetProductsArgs, update),
      );
    case "searchProducts":
      return store.dispatch(
        productsApi.util.updateQueryData(
          "searchProducts",
          entry.args as SearchProductsArgs,
          update,
        ),
      );
    case "getProductsByCategory":
      return store.dispatch(
        productsApi.util.updateQueryData(
          "getProductsByCategory",
          entry.args as GetProductsByCategoryArgs,
          update,
        ),
      );
  }
}

function hasCachedDetailEntry(store: AppStore, productId: number): boolean {
  const entries = store.getState().api.queries;
  for (const query of Object.values(entries)) {
    if (!query) continue;
    const raw = query as unknown as RawQueryEntry;
    if (raw.endpointName === "getProduct" && raw.originalArgs === productId) return true;
  }
  return false;
}

function collectUndo(undos: (() => void)[]): CachePatch {
  return {
    undo() {
      for (let index = undos.length - 1; index >= 0; index -= 1) {
        undos[index]?.();
      }
    },
  };
}

export function patchProductUpdate(store: AppStore, next: Product): CachePatch {
  const undos: (() => void)[] = [];

  for (const entry of readCachedListEntries(store)) {
    if (!entry.data.products.some((product) => product.id === next.id)) continue;
    const entrySlug = categorySlugOf(entry);
    const result = dispatchListUpdate(store, entry, (draft) => {
      const index = draft.products.findIndex((product) => product.id === next.id);
      if (index === -1) return;

      if (entrySlug !== null && entrySlug !== next.category) {
        draft.products.splice(index, 1);
        draft.total = Math.max(0, draft.total - 1);
        return;
      }

      draft.products[index] = { ...next };
    });

    if (result.patches.length > 0) undos.push(() => result.undo());
  }

  if (hasCachedDetailEntry(store, next.id)) {
    const detailResult = store.dispatch(
      productsApi.util.updateQueryData("getProduct", next.id, (draft) => {
        Object.assign(draft, next);
      }),
    );
    if (detailResult.patches.length > 0) undos.push(() => detailResult.undo());
  }

  return collectUndo(undos);
}

function isDefaultFirstPageArgs(args: unknown): args is GetProductsArgs {
  if (typeof args !== "object" || args === null) return false;
  const candidate = args as { limit?: unknown; skip?: unknown; sortBy?: unknown; order?: unknown };
  if (candidate.limit !== 12) return false;
  if (candidate.skip !== undefined && candidate.skip !== 0) return false;
  if (candidate.sortBy !== undefined || candidate.order !== undefined) return false;
  return true;
}

export function patchProductCreate(store: AppStore, product: Product): CachePatch {
  const entry = readCachedListEntries(store).find(
    (candidate) =>
      candidate.endpointName === "getProducts" && isDefaultFirstPageArgs(candidate.args),
  );
  if (!entry) return { undo() {} };
  if (entry.data.products.some((item) => item.id === product.id)) return { undo() {} };

  const result = dispatchListUpdate(store, entry, (draft) => {
    if (draft.products.some((item) => item.id === product.id)) return;
    draft.products.unshift({ ...product });
    draft.total += 1;
  });

  if (result.patches.length === 0) return { undo() {} };
  return collectUndo([() => result.undo()]);
}

export function patchProductDelete(store: AppStore, productId: number): CachePatch {
  const undos: (() => void)[] = [];

  for (const entry of readCachedListEntries(store)) {
    if (!entry.data.products.some((product) => product.id === productId)) continue;
    const result = dispatchListUpdate(store, entry, (draft) => {
      const index = draft.products.findIndex((product) => product.id === productId);
      if (index === -1) return;
      draft.products.splice(index, 1);
      draft.total = Math.max(0, draft.total - 1);
    });

    if (result.patches.length > 0) undos.push(() => result.undo());
  }

  return collectUndo(undos);
}
