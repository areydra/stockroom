import type { Product } from "@/types/product.types";

export function mergeSessionPreviewProduct(
  serverProduct: Product,
  sessionEdit: Product | null,
): Product {
  if (!sessionEdit) return serverProduct;
  return { ...serverProduct, ...sessionEdit };
}
