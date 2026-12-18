import { describe, expect, it } from "vitest";

import type { Product, UpdateProductRequest } from "@/types/product.types";

import { buildOptimisticProduct } from "./optimistic-product";

const previous: Product = {
  id: 1,
  title: "Essence Mascara Lash Princess",
  description: "A volumising mascara that lifts lashes for a dramatic look all day.",
  category: "beauty",
  price: 9.99,
  discountPercentage: 7.17,
  rating: 4.94,
  stock: 5,
  brand: "Essence",
  sku: "SKU-BE-0001",
  weight: 2,
  dimensions: { width: 15, height: 13, depth: 22 },
  availabilityStatus: "Low Stock",
  thumbnail: "https://cdn.dummyjson.com/thumb.webp",
  variations: [],
  requiresSpecialHandling: false,
};

function request(overrides: Partial<UpdateProductRequest> = {}): UpdateProductRequest {
  return {
    title: "Reneted Mascara",
    brand: "Essence",
    category: "beauty",
    description: "A volumising mascara that lifts lashes for a dramatic look all day.",
    price: 19.99,
    stock: 13,
    discountPercentage: 0,
    variations: [],
    weight: 2,
    dimensions: { width: 15, height: 13, depth: 22 },
    requiresSpecialHandling: false,
    ...overrides,
  };
}

describe("buildOptimisticProduct", () => {
  it("applies request values, local stock mapping and keeps non-editable fields", () => {
    const next = buildOptimisticProduct(previous, request({ stock: 13 }));

    expect(next.title).toBe("Reneted Mascara");
    expect(next.price).toBe(19.99);
    expect(next.stock).toBe(13);
    expect(next.availabilityStatus).toBe("In Stock");
    expect(next.sku).toBe("SKU-BE-0001");
    expect(next.rating).toBe(4.94);
    expect(next.thumbnail).toBe(previous.thumbnail);
    expect(next.requiresSpecialHandling).toBe(false);
    expect("hazardousMaterialDisclaimer" in next).toBe(false);
    expect("specialShippingNotes" in next).toBe(false);
  });

  it("maps low stock and out of stock locally", () => {
    expect(buildOptimisticProduct(previous, request({ stock: 1 })).availabilityStatus).toBe(
      "Low Stock",
    );
    expect(buildOptimisticProduct(previous, request({ stock: 0 })).availabilityStatus).toBe(
      "Out of Stock",
    );
  });

  it("preserves the server badge when stock did not change", () => {
    const unknown = { ...previous, availabilityStatus: null };
    expect(buildOptimisticProduct(unknown, request({ stock: 5 })).availabilityStatus).toBeNull();
  });

  it("preserves isSessionLocal for session-created products and omits it for API products", () => {
    const local = buildOptimisticProduct({ ...previous, isSessionLocal: true }, request());
    expect(local.isSessionLocal).toBe(true);

    const api = buildOptimisticProduct(previous, request());
    expect("isSessionLocal" in api).toBe(false);
  });

  it("keeps conditional shipping fields only when special handling is enabled", () => {
    const next = buildOptimisticProduct(
      previous,
      request({
        requiresSpecialHandling: true,
        hazardousMaterialDisclaimer: true,
        specialShippingNotes: "Keep upright and handle in",
      }),
    );
    expect(next.requiresSpecialHandling).toBe(true);
    expect(next.hazardousMaterialDisclaimer).toBe(true);
    expect(next.specialShippingNotes).toBe("Keep upright and handle in");
  });

  it("defaults shipping notes to empty when special handling is enabled without notes", () => {
    const next = buildOptimisticProduct(previous, request({ requiresSpecialHandling: true }));

    expect(next.requiresSpecialHandling).toBe(true);
    expect(next.hazardousMaterialDisclaimer).toBe(true);
    expect(next.specialShippingNotes).toBe("");
  });
});
