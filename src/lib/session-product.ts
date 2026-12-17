import { SESSION_SKU_PREFIX } from "@/constants/inventory";
import type { Product } from "@/types/product.types";

import { stockToAvailabilityStatus } from "./product-availability";
import { toProductRequest } from "./product-wizard-defaults";

import type { ProductWizardFormValues } from "./product-wizard-schema";

export type SessionProductIdentity = {
  id: number;
  sku: string;
};

let nextSessionProductSequence = 1;

export function resetSessionProductSequenceForTests(): void {
  nextSessionProductSequence = 1;
}

export function allocateSessionIdentity(): SessionProductIdentity {
  const sequence = nextSessionProductSequence;
  nextSessionProductSequence += 1;
  return {
    id: -sequence,
    sku: `${SESSION_SKU_PREFIX}${String(sequence).padStart(4, "0")}`,
  };
}

export function buildCreatedProduct(
  values: ProductWizardFormValues,
  identity: SessionProductIdentity,
): Product {
  const request = toProductRequest(values);
  const base: Product = {
    id: identity.id,
    title: request.title,
    description: request.description,
    category: request.category,
    price: request.price,
    discountPercentage: request.discountPercentage,
    rating: 0,
    stock: request.stock,
    brand: request.brand,
    sku: identity.sku,
    weight: request.weight,
    dimensions: { ...request.dimensions },
    availabilityStatus: stockToAvailabilityStatus(request.stock),
    thumbnail: "",
    variations: request.variations.map((variation) => ({ ...variation })),
    requiresSpecialHandling: request.requiresSpecialHandling,
    isSessionLocal: true,
  };

  if (!request.requiresSpecialHandling) return base;

  return {
    ...base,
    hazardousMaterialDisclaimer: true,
    specialShippingNotes: request.specialShippingNotes ?? "",
  };
}
