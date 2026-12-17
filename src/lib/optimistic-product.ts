import type { Product, UpdateProductRequest } from "@/types/product.types";

import { stockToAvailabilityStatus } from "./product-availability";

export function buildOptimisticProduct(previous: Product, request: UpdateProductRequest): Product {
  const base: Product = {
    id: previous.id,
    title: request.title,
    description: request.description,
    category: request.category,
    price: request.price,
    discountPercentage: request.discountPercentage,
    rating: previous.rating,
    stock: request.stock,
    brand: request.brand,
    sku: previous.sku,
    weight: request.weight,
    dimensions: {
      width: request.dimensions.width,
      height: request.dimensions.height,
      depth: request.dimensions.depth,
    },
    availabilityStatus:
      request.stock === previous.stock
        ? previous.availabilityStatus
        : stockToAvailabilityStatus(request.stock),
    thumbnail: previous.thumbnail,
    variations: request.variations.map((variation) => ({ ...variation })),
    requiresSpecialHandling: request.requiresSpecialHandling,
    ...(previous.isSessionLocal ? { isSessionLocal: true } : {}),
  };

  if (!request.requiresSpecialHandling) return base;

  return {
    ...base,
    hazardousMaterialDisclaimer: true,
    specialShippingNotes: request.specialShippingNotes ?? "",
  };
}
