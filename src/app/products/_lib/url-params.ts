import type { FiltersState, SortValue } from "@/types/product.types";

export const SORT_VALUES: readonly SortValue[] = [
  "price_asc",
  "price_desc",
  "title_asc",
  "title_desc",
  "rating_desc",
];

export type SearchParamsLike = {
  get(name: string): string | null;
};

function isSortValue(value: string): value is SortValue {
  return (SORT_VALUES as readonly string[]).includes(value);
}

function parsePage(raw: string | null): number {
  if (raw === null) return 1;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return 1;
  const value = Number(trimmed);
  return Number.isInteger(value) && value >= 1 ? value : 1;
}

function parseCategory(raw: string | null, categorySlugs: readonly string[] | null): string | null {
  if (raw === null) return null;
  const slug = raw.trim();
  if (slug.length === 0 || slug === "all") return null;
  if (categorySlugs !== null && !categorySlugs.includes(slug)) return null;
  return slug;
}

export function parseUrlParams(
  params: SearchParamsLike,
  categorySlugs: readonly string[] | null = null,
): FiltersState {
  const search = (params.get("search") ?? "").trim();
  const category = parseCategory(params.get("category"), categorySlugs);
  const sortRaw = params.get("sort");
  const sort = sortRaw !== null && isSortValue(sortRaw) ? sortRaw : null;
  const page = parsePage(params.get("page"));

  return { search, category, sort, page };
}

export function serializeFilters(filters: FiltersState): string {
  const params = new URLSearchParams();

  const search = filters.search.trim();
  if (search.length > 0) params.set("search", search);

  const category = filters.category?.trim() ?? "";
  if (category.length > 0 && category !== "all") params.set("category", category);

  if (filters.sort !== null && isSortValue(filters.sort)) params.set("sort", filters.sort);

  const page = Number.isInteger(filters.page) && filters.page >= 1 ? filters.page : 1;
  params.set("page", String(page));

  return params.toString();
}

export function buildProductsHref(filters: FiltersState): string {
  return `/products?${serializeFilters(filters)}`;
}

export function areFiltersEqual(a: FiltersState, b: FiltersState): boolean {
  return (
    a.search === b.search && a.category === b.category && a.sort === b.sort && a.page === b.page
  );
}
