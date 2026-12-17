import type { Category } from "@/types/product.types";

import { getCategoryLabel } from "./product-category-label";

export type CategoryOption = {
  value: string | null;
  label: string;
};

export function buildCategoryOptions(
  categories: readonly Category[] | undefined,
  query: string,
): CategoryOption[] {
  const all: CategoryOption = { value: null, label: "All categories" };
  if (categories === undefined) return [all];

  const needle = query.trim().toLowerCase();
  const sorted = [...categories].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    return byName !== 0 ? byName : a.slug.localeCompare(b.slug);
  });
  const filtered =
    needle.length === 0
      ? sorted
      : sorted.filter((category) => categorySearchText(category.name).includes(needle));

  return [all, ...filtered.map((category) => ({ value: category.slug, label: category.name }))];
}

function categorySearchText(name: string): string {
  return name.toLowerCase().replace(/\bwomens\b/g, "we");
}

export function getCategoryLabelForValue(
  value: string | null,
  categories: readonly Category[] | undefined,
): string {
  if (value === null) return "All categories";
  return getCategoryLabel(value, categories);
}
