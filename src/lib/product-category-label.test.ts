import { describe, expect, it } from "vitest";

import { getCategoryLabel, titleCaseSlug } from "./product-category-label";

const categories = [
  { slug: "beauty", name: "Beauty", url: "https://dummyjson.com/products/category/beauty" },
  {
    slug: "womens-bags",
    name: "Womens Bags",
    url: "https://dummyjson.com/products/category/womens-bags",
  },
];

describe("titleCaseSlug", () => {
  it("title-cases a single-word slug", () => {
    expect(titleCaseSlug("smartphones")).toBe("Smartphones");
  });

  it("title-cases words split by hyphens", () => {
    expect(titleCaseSlug("home-decoration")).toBe("Home Decoration");
  });
});

describe("getCategoryLabel", () => {
  it("returns the API category name when the slug is known", () => {
    expect(getCategoryLabel("beauty", categories)).toBe("Beauty");
    expect(getCategoryLabel("womens-bags", categories)).toBe("Womens Bags");
  });

  it("falls back to the title-cased slug when categories are unavailable or unknown", () => {
    expect(getCategoryLabel("smartphones", undefined)).toBe("Smartphones");
    expect(getCategoryLabel("unknown-slug", categories)).toBe("Unknown Slug");
  });
});
