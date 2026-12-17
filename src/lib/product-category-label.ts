import type { Category } from "@/types/product.types";

export function titleCaseSlug(slug: string): string {
  return slug
    .split("-")
    .filter((word) => word.length > 0)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function getCategoryLabel(
  slug: string,
  categories: readonly Category[] | null | undefined,
): string {
  const match = categories?.find((category) => category.slug === slug);
  if (match) return match.name;
  return titleCaseSlug(slug);
}
