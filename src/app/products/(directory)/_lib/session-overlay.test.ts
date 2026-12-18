import { describe, expect, it } from "vitest";

import type { Product } from "@/types/product.types";

import {
  isSessionLocalProduct,
  matchesSessionSearch,
  mergeSessionOverlayProducts,
} from "./session-overlay";

function product(overrides: Partial<Product> & { id: number }): Product {
  return {
    title: `Product ${overrides.id}`,
    description: "A description long enough for the fixture.",
    category: "laptops",
    price: 10,
    discountPercentage: 0,
    rating: 0,
    stock: 5,
    brand: "Nova",
    sku: "LAP-NOV-PRO-001",
    weight: 1,
    dimensions: { width: 1, height: 1, depth: 1 },
    availabilityStatus: "Low Stock",
    thumbnail: "",
    variations: [],
    requiresSpecialHandling: false,
    ...overrides,
  };
}

describe("isSessionLocalProduct", () => {
  it("is true only for explicit isSessionLocal markers", () => {
    expect(isSessionLocalProduct(product({ id: -1, isSessionLocal: true }))).toBe(true);
    expect(isSessionLocalProduct(product({ id: 1 }))).toBe(false);
    expect(isSessionLocalProduct(product({ id: 2, isSessionLocal: false }))).toBe(false);
  });
});

describe("matchesSessionSearch", () => {
  const lamp = product({ id: -1, title: "Session Search Lamp", isSessionLocal: true });

  it("matches a trimmed, case-insensitive title substring", () => {
    expect(matchesSessionSearch(lamp, "  LAMP  ")).toBe(true);
    expect(matchesSessionSearch(lamp, "session search")).toBe(true);
    expect(matchesSessionSearch(lamp, "")).toBe(true);
    expect(matchesSessionSearch(lamp, "   ")).toBe(true);
  });

  it("matches title only, mirroring the server search endpoint", () => {
    expect(matchesSessionSearch(lamp, "Nova")).toBe(false);
    expect(matchesSessionSearch(lamp, "description")).toBe(false);
    expect(matchesSessionSearch(lamp, "LAP-NOV-PRO-001")).toBe(false);
    expect(matchesSessionSearch(lamp, "chair")).toBe(false);
  });
});

describe("mergeSessionOverlayProducts", () => {
  it("keeps session rows first and dedupes by id without mutating inputs", () => {
    const session = [product({ id: -1, title: "Session First", isSessionLocal: true })];
    const server = [
      product({ id: 1, title: "Server One" }),
      product({ id: -1, title: "Duplicate Session" }),
      product({ id: 2, title: "Server Two" }),
    ];

    const merged = mergeSessionOverlayProducts(session, server);

    expect(merged.map((item) => item.id)).toEqual([-1, 1, 2]);
    expect(merged[0]?.title).toBe("Session First");
    expect(session.map((item) => item.id)).toEqual([-1]);
    expect(server.map((item) => item.id)).toEqual([1, -1, 2]);
  });

  it("keeps the first duplicate when session rows or server rows repeat an id", () => {
    const session = [
      product({ id: -1, title: "Session First", isSessionLocal: true }),
      product({ id: -1, title: "Session Duplicate", isSessionLocal: true }),
      product({ id: -2, title: "Session Second", isSessionLocal: true }),
    ];
    const server = [
      product({ id: 1, title: "Server One" }),
      product({ id: 1, title: "Server Duplicate" }),
      product({ id: 2, title: "Server Two" }),
    ];

    const merged = mergeSessionOverlayProducts(session, server);

    expect(merged.map((item) => item.id)).toEqual([-1, -2, 1, 2]);
    expect(merged.map((item) => item.title)).toEqual([
      "Session First",
      "Session Second",
      "Server One",
      "Server Two",
    ]);
  });
});
