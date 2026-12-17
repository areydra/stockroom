import { beforeEach, describe, expect, it } from "vitest";

import { allocateSessionIdentity } from "./session-product";
import { buildCreatedProduct, resetSessionProductSequenceForTests } from "./session-product";

import type { ProductWizardFormValues } from "./product-wizard-schema";

const VALUES: ProductWizardFormValues = {
  title: "  Spec Probe Widget  ",
  brand: "  ProbeCo  ",
  category: "smartphones",
  description: "  A sturdy probe widget for testing create flows.  ",
  price: "19.99",
  stock: "7",
  discount: "",
  variations: [
    { color: " Red ", size: " M ", sku: " SKU-RED-1001 ", extraPrice: "2.5" },
    { color: "Blue", size: "L", sku: "SKU-BLU-1002", extraPrice: "" },
  ],
  weight: "0.5",
  width: "10",
  height: "20",
  depth: "30",
  requiresSpecialHandling: false,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "  Leftover text ignored  ",
};

describe("allocateSessionIdentity", () => {
  beforeEach(() => {
    resetSessionProductSequenceForTests();
  });

  it("allocates negative ids and DummyJSON-style product SKUs in order", () => {
    expect(allocateSessionIdentity(VALUES)).toEqual({
      id: -1,
      sku: "SMA-PRO-SPE-001",
    });
    expect(allocateSessionIdentity(VALUES)).toEqual({
      id: -2,
      sku: "SMA-PRO-SPE-002",
    });
    expect(allocateSessionIdentity(VALUES)).toEqual({
      id: -3,
      sku: "SMA-PRO-SPE-003",
    });
  });

  it("restarts at -1 and suffix 001 after the test reset hook", () => {
    allocateSessionIdentity(VALUES);
    allocateSessionIdentity(VALUES);
    resetSessionProductSequenceForTests();

    expect(allocateSessionIdentity(VALUES)).toEqual({
      id: -1,
      sku: "SMA-PRO-SPE-001",
    });
  });
});

describe("buildCreatedProduct", () => {
  it("synthesizes a session-local product from trimmed form values", () => {
    const product = buildCreatedProduct(VALUES, { id: -1, sku: "SMA-PRO-SPE-001" });

    expect(product).toEqual({
      id: -1,
      title: "Spec Probe Widget",
      brand: "ProbeCo",
      category: "smartphones",
      description: "A sturdy probe widget for testing create flows.",
      price: 19.99,
      stock: 7,
      discountPercentage: 0,
      rating: 0,
      sku: "SMA-PRO-SPE-001",
      weight: 0.5,
      dimensions: { width: 10, height: 20, depth: 30 },
      availabilityStatus: "Low Stock",
      thumbnail: "",
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 2.5 },
        { color: "Blue", size: "L", sku: "SKU-BLU-1002", extraPrice: 0 },
      ],
      requiresSpecialHandling: false,
      isSessionLocal: true,
    });
    expect("hazardousMaterialDisclaimer" in product).toBe(false);
    expect("specialShippingNotes" in product).toBe(false);
  });

  it("maps availability from stock and keeps conditional shipping fields when fragile is on", () => {
    const fragile = buildCreatedProduct(
      {
        ...VALUES,
        stock: "0",
        requiresSpecialHandling: true,
        hazardousMaterialDisclaimer: true,
        specialShippingNotes: "  Handle with care.  ",
      },
      { id: -3, sku: "SMA-PRO-SPE-003" },
    );

    expect(fragile.availabilityStatus).toBe("Out of Stock");
    expect(fragile.requiresSpecialHandling).toBe(true);
    expect(fragile.hazardousMaterialDisclaimer).toBe(true);
    expect(fragile.specialShippingNotes).toBe("Handle with care.");

    expect(
      buildCreatedProduct({ ...VALUES, stock: "12" }, { id: -4, sku: "SMA-PRO-SPE-004" })
        .availabilityStatus,
    ).toBe("Low Stock");
    expect(
      buildCreatedProduct({ ...VALUES, stock: "13" }, { id: -5, sku: "SMA-PRO-SPE-005" })
        .availabilityStatus,
    ).toBe("In Stock");
  });

  it("copies variation rows instead of sharing the form rows", () => {
    const product = buildCreatedProduct(VALUES, { id: -1, sku: "SMA-PRO-SPE-001" });

    expect(product.variations[0]).not.toBe(VALUES.variations[0]);
    expect(product.variations[1]).not.toBe(VALUES.variations[1]);
  });
});
