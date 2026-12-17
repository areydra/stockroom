import { PAGE_SIZE, SORT_OPTIONS } from "@/constants/inventory";
import type {
  FiltersState,
  GetProductsArgs,
  GetProductsByCategoryArgs,
  Product,
  SearchProductsArgs,
  SortField,
  SortOrder,
  SortValue,
} from "@/types/product.types";

export type ClientFilter = {
  category: string | null;
};

export type ClientSort = {
  field: SortField;
  order: SortOrder;
};

export type QueryPlan =
  | {
      endpoint: "getProducts";
      args: GetProductsArgs;
      mode: "server" | "client";
      clientFilter?: ClientFilter;
      clientSort?: ClientSort;
    }
  | {
      endpoint: "searchProducts";
      args: SearchProductsArgs;
      mode: "server" | "client";
      clientFilter?: ClientFilter;
      clientSort?: ClientSort;
    }
  | {
      endpoint: "getProductsByCategory";
      args: GetProductsByCategoryArgs;
      mode: "server" | "client";
      clientFilter?: ClientFilter;
      clientSort?: ClientSort;
    };

function toClientSort(sort: SortValue | null): ClientSort | null {
  if (sort === null) return null;
  const option = SORT_OPTIONS.find((entry) => entry.value === sort);
  if (!option || option.sortBy === null || option.order === null) return null;
  return { field: option.sortBy, order: option.order };
}

export function buildQueryPlan(filters: FiltersState): QueryPlan {
  const search = filters.search.trim();
  const hasSearch = search.length > 0;

  const trimmedCategory = filters.category?.trim() ?? "";
  const category = trimmedCategory.length > 0 && trimmedCategory !== "all" ? trimmedCategory : null;

  const hasSort = filters.sort !== null;
  const clientSort = toClientSort(filters.sort);
  const skip = (Math.max(1, filters.page) - 1) * PAGE_SIZE;

  if (hasSearch && category === null && !hasSort) {
    return {
      endpoint: "searchProducts",
      args: { q: search, limit: 12, skip },
      mode: "server",
    };
  }

  if (hasSearch) {
    return {
      endpoint: "searchProducts",
      args: { q: search, limit: 0 },
      mode: "client",
      ...(category !== null ? { clientFilter: { category } } : {}),
      ...(clientSort !== null ? { clientSort } : {}),
    };
  }

  if (category !== null) {
    if (!hasSort) {
      return {
        endpoint: "getProductsByCategory",
        args: { slug: category, limit: 12, skip },
        mode: "server",
      };
    }
    return {
      endpoint: "getProductsByCategory",
      args: { slug: category, limit: 0 },
      mode: "client",
      ...(clientSort !== null ? { clientSort } : {}),
    };
  }

  if (hasSort && clientSort !== null) {
    return {
      endpoint: "getProducts",
      args: { limit: 12, skip, sortBy: clientSort.field, order: clientSort.order },
      mode: "server",
    };
  }

  return { endpoint: "getProducts", args: { limit: 12, skip }, mode: "server" };
}

export function toFullListPlan(plan: QueryPlan): QueryPlan {
  if (plan.mode === "client") return plan;

  if (plan.endpoint === "getProducts") {
    const { sortBy, order } = plan.args;
    return {
      ...plan,
      args: {
        limit: 0,
        ...(sortBy === undefined ? {} : { sortBy }),
        ...(order === undefined ? {} : { order }),
      },
      mode: "client",
    };
  }

  if (plan.endpoint === "searchProducts") {
    return {
      ...plan,
      args: { q: plan.args.q, limit: 0 },
      mode: "client",
    };
  }

  return {
    ...plan,
    args: { slug: plan.args.slug, limit: 0 },
    mode: "client",
  };
}

export type ClientStageResult = {
  products: Product[];
  total: number;
};

function compareField(a: Product, b: Product, field: SortField): number {
  if (field === "title") {
    return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  }
  return a.price - b.price;
}

export function applyClientStage(
  products: readonly Product[],
  filters: FiltersState,
  pageSize: number = PAGE_SIZE,
): ClientStageResult {
  const trimmedCategory = filters.category?.trim() ?? "";
  const category = trimmedCategory.length > 0 && trimmedCategory !== "all" ? trimmedCategory : null;

  const filtered =
    category === null ? [...products] : products.filter((product) => product.category === category);

  const clientSort = toClientSort(filters.sort);
  const sorted =
    clientSort === null
      ? filtered
      : [...filtered].sort((a, b) => {
          const comparison = compareField(a, b, clientSort.field);
          if (comparison !== 0) return clientSort.order === "asc" ? comparison : -comparison;
          return a.id - b.id;
        });

  const page = Math.max(1, filters.page);
  const skip = (page - 1) * pageSize;

  return {
    products: sorted.slice(skip, skip + pageSize),
    total: sorted.length,
  };
}
