import { describe, expect, it } from "vitest";

import type { Product } from "@/types/product.types";

import {
  EMPTY_PRODUCT_FORM_VALUES,
  productToFormDefaults,
  toProductRequest,
} from "./product-wizard-defaults";

const PRODUCT: Product = {
  id: 1,
  title: "Essence Mascara Lash Princess",
  description: "A long enough product description for validation.",
  category: "beauty",
  price: 9.99,
  discountPercentage: 10,
  rating: 4.5,
  stock: 99,
  brand: "Essence",
  sku: "BEA-ESS-ESS-001",
  weight: 1,
  dimensions: { width: 10, height: 20, depth: 30 },
  availabilityStatus: "In Stock",
  thumbnail: "",
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 2 }],
  requiresSpecialHandling: true,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "Handle with care.",
};

describe("product-wizard-defaults", () => {
  it("exposes blank defaults for a fresh form", () => {
    expect(EMPTY_PRODUCT_FORM_VALUES).toEqual({
      title: "",
      brand: "",
      category: "",
      description: "",
      price: "",
      stock: "",
      discount: "",
      variations: [],
      weight: "",
      width: "",
      height: "",
      depth: "",
      requiresSpecialHandling: false,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "",
    });
  });

  it("maps a cached product to string form defaults", () => {
    expect(productToFormDefaults(PRODUCT)).toEqual({
      title: "Essence Mascara Lash Princess",
      brand: "Essence",
      category: "beauty",
      description: "A long enough product description for validation.",
      price: "9.99",
      stock: "99",
      discount: "10",
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
      weight: "1",
      width: "10",
      height: "20",
      depth: "30",
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Handle with care.",
    });
  });

  it("builds the shared product request including conditional fragile keys when fragile is on", () => {
    expect(
      toProductRequest({
        ...productToFormDefaults(PRODUCT),
        title: "  New title  ",
        brand: "  Essence  ",
        specialShippingNotes: "  Handle with care.  ",
        variations: [{ color: " Red ", size: " M ", sku: " SKU-RED-1001 ", extraPrice: "" }],
      }),
    ).toEqual({
      title: "New title",
      brand: "Essence",
      category: "beauty",
      description: "A long enough product description for validation.",
      price: 9.99,
      stock: 99,
      discountPercentage: 10,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
      weight: 1,
      dimensions: { width: 10, height: 20, depth: 30 },
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Handle with care.",
    });
  });

  it("omits conditional fragile keys and maps a blank discount to 0 when fragile is off", () => {
    const request = toProductRequest({
      ...productToFormDefaults(PRODUCT),
      requiresSpecialHandling: false,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Still filled",
      discount: "",
    });

    expect(request.requiresSpecialHandling).toBe(false);
    expect(request.discountPercentage).toBe(0);
    expect("hazardousMaterialDisclaimer" in request).toBe(false);
    expect("specialShippingNotes" in request).toBe(false);
  });
});

describe("toProductRequest", () => {
  it("trims strings, maps numbers, turns blank optionals into 0, and omits conditional keys when fragile is off", () => {
    const request = toProductRequest({
      ...productToFormDefaults(PRODUCT),
      title: "  New title  ",
      brand: "  Essence  ",
      description: "  A long enough product description for validation.  ",
      discount: "",
      variations: [{ color: " Red ", size: " M ", sku: " SKU-RED-1001 ", extraPrice: "" }],
      requiresSpecialHandling: false,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Leftover notes text",
    });

    expect(request).toEqual({
      title: "New title",
      brand: "Essence",
      category: "beauty",
      description: "A long enough product description for validation.",
      price: 9.99,
      stock: 99,
      discountPercentage: 0,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
      weight: 1,
      dimensions: { width: 10, height: 20, depth: 30 },
      requiresSpecialHandling: false,
    });
    expect("hazardousMaterialDisclaimer" in request).toBe(false);
    expect("specialShippingNotes" in request).toBe(false);
  });

  it("includes the hazardous declaration and trimmed notes only when fragile is on", () => {
    const request = toProductRequest({
      ...productToFormDefaults(PRODUCT),
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "  Handle with care.  ",
    });

    expect(request.requiresSpecialHandling).toBe(true);
    expect(request.hazardousMaterialDisclaimer).toBe(true);
    expect(request.specialShippingNotes).toBe("Handle with care.");
  });
});
