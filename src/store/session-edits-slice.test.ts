import { describe, expect, it } from "vitest";

import type { Product } from "@/types/product.types";

import { recordSessionEdit, selectSessionEdit } from "./session-edits-slice";

import { makeStore } from "./index";

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    title: "Essence Mascara Lash Princess",
    description: "A long enough description for the product.",
    category: "beauty",
    price: 9.99,
    discountPercentage: 0,
    rating: 4.5,
    stock: 10,
    brand: "Essence",
    sku: "BEA-ESS-ESS-001",
    weight: 1,
    dimensions: { width: 10, height: 20, depth: 30 },
    availabilityStatus: "In Stock",
    thumbnail: "",
    variations: [],
    requiresSpecialHandling: false,
    ...overrides,
  };
}

describe("session-edits-slice", () => {
  it("records a product edit and returns it through the selector", () => {
    const store = makeStore();
    const first = product({ title: "Edited once" });

    store.dispatch(recordSessionEdit(first));

    expect(selectSessionEdit(store.getState(), 1)).toEqual(first);
    expect(selectSessionEdit(store.getState(), 2)).toBeNull();
  });

  it("replaces the stored overlay when the same product is edited again", () => {
    const store = makeStore();
    const first = product({ title: "Edited once", price: 12.5 });
    const second = product({ title: "Edited twice", price: 18.75 });

    store.dispatch(recordSessionEdit(first));
    store.dispatch(recordSessionEdit(second));

    expect(selectSessionEdit(store.getState(), 1)).toEqual(second);
  });
});
