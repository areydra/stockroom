import { describe, expect, it } from "vitest";

import type { Category } from "@/types/product.types";

import { buildCategoryOptions, getCategoryLabelForValue } from "./product-category-options";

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

  it("matches the five Womens categories when the query is we", () => {
    const womensCategories: Category[] = [
      {
        slug: "womens-bags",
        name: "Womens Bags",
        url: "https://dummyjson.com/products/category/womens-bags",
      },
      {
        slug: "womens-dresses",
        name: "Womens Dresses",
        url: "https://dummyjson.com/products/category/womens-dresses",
      },
      {
        slug: "womens-jewellery",
        name: "Womens Jewellery",
        url: "https://dummyjson.com/products/category/womens-jewellery",
      },
      {
        slug: "womens-shoes",
        name: "Womens Shoes",
        url: "https://dummyjson.com/products/category/womens-shoes",
      },
      {
        slug: "womens-watches",
        name: "Womens Watches",
        url: "https://dummyjson.com/products/category/womens-watches",
      },
    ];
    expect(buildCategoryOptions(womensCategories, "we").map((option) => option.label)).toEqual([
      "All categories",
      "Womens Bags",
      "Womens Dresses",
      "Womens Jewellery",
      "Womens Shoes",
      "Womens Watches",
    ]);
  });

  it("keeps only All categories when nothing matches or categories are unavailable", () => {
    expect(buildCategoryOptions(CATEGORIES, "zzz")).toEqual([
      { value: null, label: "All categories" },
    ]);
    expect(buildCategoryOptions(undefined, "")).toEqual([{ value: null, label: "All categories" }]);
  });

  it("orders categories with equal display names by slug", () => {
    const tied: Category[] = [
      {
        slug: "z-same",
        name: "Same",
        url: "https://dummyjson.com/products/category/z-same",
      },
      {
        slug: "a-same",
        name: "Same",
        url: "https://dummyjson.com/products/category/a-same",
      },
      {
        slug: "m-same",
        name: "Same",
        url: "https://dummyjson.com/products/category/m-same",
      },
    ];

    expect(buildCategoryOptions(tied, "").map((option) => option.value)).toEqual([
      null,
      "a-same",
      "m-same",
      "z-same",
    ]);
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
