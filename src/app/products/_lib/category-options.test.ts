import { describe, expect, it } from "vitest";

import type { Category } from "@/types/product.types";

import { buildCategoryOptions, getCategoryLabelForValue } from "./category-options";

const CATEGORIES: Category[] = [
  {
    slug: "smartphones",
    name: "Smartphones",
    url: "https://dummyjson.com/products/category/smartphones",
  },
  { slug: "beauty", name: "Beauty", url: "https://dummyjson.com/products/category/beauty" },
  { slug: "laptops", name: "Laptops", url: "https://dummyjson.com/products/category/laptops" },
  {
    slug: "mens-watches",
    name: "Mens Watches",
    url: "https://dummyjson.com/products/category/mens-watches",
  },
];

describe("buildCategoryOptions", () => {
  it("puts All categories first, then categories sorted by display name", () => {
    const options = buildCategoryOptions(CATEGORIES, "");

    expect(options).toEqual([
      { value: null, label: "All categories" },
      { value: "beauty", label: "Beauty" },
      { value: "laptops", label: "Laptops" },
      { value: "mens-watches", label: "Mens Watches" },
      { value: "smartphones", label: "Smartphones" },
    ]);
  });

  it("filters category names locally using a trimmed case-insensitive query", () => {
    expect(buildCategoryOptions(CATEGORIES, "  lap ")).toEqual([
      { value: null, label: "All categories" },
      { value: "laptops", label: "Laptops" },
    ]);
    expect(buildCategoryOptions(CATEGORIES, "watch")).toEqual([
      { value: null, label: "All categories" },
      { value: "mens-watches", label: "Mens Watches" },
    ]);
  });

  it("keeps only All categories when nothing matches or categories are unavailable", () => {
    expect(buildCategoryOptions(CATEGORIES, "zzz")).toEqual([
      { value: null, label: "All categories" },
    ]);
    expect(buildCategoryOptions(undefined, "")).toEqual([{ value: null, label: "All categories" }]);
  });
});

describe("getCategoryLabelForValue", () => {
  it("uses All categories for null and the display name for a known slug", () => {
    expect(getCategoryLabelForValue(null, CATEGORIES)).toBe("All categories");
    expect(getCategoryLabelForValue("beauty", CATEGORIES)).toBe("Beauty");
  });

  it("falls back to a title-cased slug when categories are unavailable or the slug is unknown", () => {
    expect(getCategoryLabelForValue("home-decoration", undefined)).toBe("Home Decoration");
    expect(getCategoryLabelForValue("mens-shoes", CATEGORIES)).toBe("Mens Shoes");
  });
});
