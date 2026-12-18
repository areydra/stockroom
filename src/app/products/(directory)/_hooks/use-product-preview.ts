"use client";

import { useLazyGetProductQuery, productsApi } from "@/store/api/products-api";
import { useAppStore } from "@/store/typed-hooks";
import type { Product } from "@/types/product.types";

export type UseProductPreviewResult = {
  getCachedPreviewProduct: (product: Product) => Product | null;
  fetchPreviewProduct: (product: Product) => Promise<Product>;
};

export function useProductPreview(): UseProductPreviewResult {
  const store = useAppStore();
  const [triggerGetProduct] = useLazyGetProductQuery();

  function getCachedPreviewProduct(product: Product): Product | null {
    const cached = productsApi.endpoints.getProduct.select(product.id)(store.getState());
    return cached.status === "fulfilled" && cached.data ? cached.data : null;
  }

  async function fetchPreviewProduct(product: Product): Promise<Product> {
    return triggerGetProduct(product.id, true).unwrap();
  }

  return { getCachedPreviewProduct, fetchPreviewProduct };
}
