import type { Product } from "@/types/product.types";

export function isSessionLocalProduct(product: Product): boolean {
  return product.isSessionLocal === true;
}

export function matchesSessionSearch(product: Product, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (query.length === 0) return true;
  return product.title.toLowerCase().includes(query);
}

export function mergeSessionOverlayProducts(
  sessionProducts: readonly Product[],
  serverProducts: readonly Product[],
): Product[] {
  const seen = new Set<number>();
  const merged: Product[] = [];

  for (const product of sessionProducts) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    merged.push(product);
  }

  for (const product of serverProducts) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    merged.push(product);
  }

  return merged;
}
