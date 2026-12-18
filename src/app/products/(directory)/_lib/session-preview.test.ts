import { describe, expect, it } from "vitest";

import type { Product } from "@/types/product.types";

import { mergeSessionPreviewProduct } from "./session-preview";

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 2,
    title: "Fetched Product B",
    description: "A server description that is long enough.",
    category: "smartphones",
    price: 1199,
    discountPercentage: 0,
    rating: 4.8,
    stock: 99,
    brand: "Apple",
    sku: "SKU-SM-0002",
    weight: 1,
    dimensions: { width: 7.1, height: 14.7, depth: 0.8 },
    availabilityStatus: "In Stock",
    thumbnail: "",
    variations: [],
    requiresSpecialHandling: false,
    ...overrides,
  };
}

describe("mergeSessionPreviewProduct", () => {
  it("returns the server product unchanged when there is no session edit overlay", () => {
    const server = product();

    expect(mergeSessionPreviewProduct(server, null)).toBe(server);
  });

  it("overlays session edit values on top of the fetched server product", () => {
    const server = product({
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Server-only note",
    });
    const sessionEdit = product({
      title: "Edited Product B",
      price: 44.5,
      stock: 12,
      variations: [{ color: "Black", size: "L", sku: "SKU-BLK-1001", extraPrice: 3 }],
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Packed in foam and double-boxed.",
    });

    const merged = mergeSessionPreviewProduct(server, sessionEdit);

    expect(merged.title).toBe("Edited Product B");
    expect(merged.price).toBe(44.5);
    expect(merged.stock).toBe(12);
    expect(merged.variations).toEqual([
      { color: "Black", size: "L", sku: "SKU-BLK-1001", extraPrice: 3 },
    ]);
    expect(merged.specialShippingNotes).toBe("Packed in foam and double-boxed.");
    expect(merged.rating).toBe(4.8);
    expect(server.title).toBe("Fetched Product B");
    expect(sessionEdit.title).toBe("Edited Product B");
  });

  it("keeps optional server fields when the session edit does not define them", () => {
    const server = product({
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Server-only note",
    });
    const sessionEdit = product({ title: "Edited Product B", requiresSpecialHandling: false });

    const merged = mergeSessionPreviewProduct(server, sessionEdit);

    expect(merged.title).toBe("Edited Product B");
    expect(merged.hazardousMaterialDisclaimer).toBe(true);
    expect(merged.specialShippingNotes).toBe("Server-only note");
  });
});
