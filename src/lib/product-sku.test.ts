import { describe, expect, it } from "vitest";

import { SESSION_PRODUCT_SKU_PATTERN } from "@/constants/inventory";

import { buildProductSku } from "./product-sku";

const CATEGORY_PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ["beauty", "BEA"],
  ["fragrances", "FRA"],
  ["furniture", "FUR"],
  ["groceries", "GRO"],
  ["home-decoration", "HOM"],
  ["kitchen-accessories", "KIT"],
  ["laptops", "LAP"],
  ["mens-shirts", "MEN"],
  ["mens-shoes", "MEN"],
  ["mens-watches", "MEN"],
  ["mobile-accessories", "MOB"],
  ["motorcycle", "MOT"],
  ["skin-care", "SKI"],
  ["smartphones", "SMA"],
  ["sports-accessories", "SPO"],
  ["sunglasses", "SUN"],
  ["tablets", "TAB"],
  ["tops", "TOP"],
  ["vehicle", "VEH"],
  ["womens-bags", "WOM"],
  ["womens-dresses", "WOM"],
  ["womens-jewellery", "WOM"],
  ["womens-shoes", "WOM"],
  ["womens-watches", "WOM"],
];

describe("buildProductSku", () => {
  it("uses the DummyJSON category prefix for every category slug", () => {
    for (const [category, prefix] of CATEGORY_PREFIXES) {
      expect(buildProductSku({ category, brand: "Nova", title: "Water", sequence: 1 })).toBe(
        `${prefix}-NOV-WAT-001`,
      );
    }
  });

  it("builds the GRO-BRD-WAT-042 example", () => {
    const sku = buildProductSku({
      category: "groceries",
      brand: "",
      title: "Water",
      sequence: 42,
    });

    expect(sku).toBe("GRO-BRD-WAT-042");
    expect(sku).toMatch(SESSION_PRODUCT_SKU_PATTERN);
  });

  it("normalizes brand letters and falls back to BRD", () => {
    expect(
      buildProductSku({ category: "beauty", brand: "Essence", title: "Mascara", sequence: 1 }),
    ).toBe("BEA-ESS-MAS-001");
    expect(
      buildProductSku({
        category: "fragrances",
        brand: "Dolce & Gabbana",
        title: "Shine",
        sequence: 3,
      }),
    ).toBe("FRA-DOL-SHI-003");
    expect(
      buildProductSku({ category: "groceries", brand: "A", title: "Water", sequence: 1 }),
    ).toBe("GRO-BRD-WAT-001");
    expect(
      buildProductSku({ category: "groceries", brand: "   ", title: "Water", sequence: 1 }),
    ).toBe("GRO-BRD-WAT-001");
  });

  it("normalizes title letters and falls back to PRD", () => {
    expect(
      buildProductSku({
        category: "laptops",
        brand: "SmokeCo",
        title: "  Browser Session Lamp  ",
        sequence: 1,
      }),
    ).toBe("LAP-SMO-BRO-001");
    expect(
      buildProductSku({
        category: "groceries",
        brand: "Farm Fresh",
        title: "9 Lives",
        sequence: 1,
      }),
    ).toBe("GRO-FAR-LIV-001");
    expect(
      buildProductSku({ category: "groceries", brand: "Farm Fresh", title: "A!", sequence: 1 }),
    ).toBe("GRO-FAR-PRD-001");
  });

  it("pads the sequence to three digits and matches the session product SKU pattern", () => {
    for (const sequence of [1, 9, 10, 42, 194, 999]) {
      const sku = buildProductSku({
        category: "groceries",
        brand: "Farm Fresh",
        title: "Water",
        sequence,
      });
      expect(sku).toBe(`GRO-FAR-WAT-${String(sequence).padStart(3, "0")}`);
      expect(sku).toMatch(SESSION_PRODUCT_SKU_PATTERN);
    }
  });
});
