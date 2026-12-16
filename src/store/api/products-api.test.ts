// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { RawProduct } from "@/types/product.types";

import { toCategories, toProduct, toProductPage } from "./products-api";

function rawProduct(overrides: Partial<RawProduct> = {}): RawProduct {
  return {
    id: 1,
    title: "Essence Mascara Lash Princess",
    description: "A volumising mascara with a bold finish.",
    category: "beauty",
    price: 9.99,
    discountPercentage: 7.17,
    rating: 4.94,
    stock: 5,
    brand: "Essence",
    sku: "BEA-ESS-ESS",
    weight: 2,
    dimensions: { width: 10, height: 20, depth: 30 },
    availabilityStatus: "Low Stock",
    thumbnail: "https://cdn.dummyjson.com/product-images/beauty/essence-mascara/thumbnail.webp",
    reviews: [{ reviewerName: "Jane Doe", reviewerEmail: "jane@example.com", comment: "Love it" }],
    tags: ["makeup", "beauty"],
    images: ["https://cdn.dummyjson.com/other.webp"],
    warrantyInformation: "1 year warranty",
    shippingInformation: "Ships in 2 weeks",
    returnPolicy: "No return policy",
    minimumOrderQuantity: 1,
    meta: { createdAt: "2025-01-01T00:00:00.000Z" },
    ...overrides,
  };
}

describe("toProduct", () => {
  it("keeps exactly the section 6 product fields", () => {
    const product = toProduct(rawProduct());

    expect(Object.keys(product).sort()).toEqual([
      "availabilityStatus",
      "brand",
      "category",
      "description",
      "dimensions",
      "discountPercentage",
      "id",
      "price",
      "rating",
      "requiresSpecialHandling",
      "sku",
      "stock",
      "thumbnail",
      "title",
      "variations",
      "weight",
    ]);
    expect(product.dimensions).toEqual({ width: 10, height: 20, depth: 30 });
    expect(product.discountPercentage).toBe(7.17);
    expect(product.availabilityStatus).toBe("Low Stock");
  });

  it("strips review PII and unrelated API fields", () => {
    const serialised = JSON.stringify(toProduct(rawProduct())).toLowerCase();

    for (const forbidden of [
      "reviews",
      "reviewername",
      "revieweremail",
      "jane doe",
      "jane@example.com",
      "tags",
      "warrantyinformation",
      "shippinginformation",
      "returnpolicy",
      "minimumorderquantity",
      "meta",
    ]) {
      expect(serialised).not.toContain(forbidden);
    }
    expect(serialised).not.toContain('"images"');
  });

  it("maps unknown or missing availability to null, and missing thumbnail or brand to empty strings", () => {
    expect(
      toProduct(rawProduct({ availabilityStatus: "Backordered" })).availabilityStatus,
    ).toBeNull();
    expect(toProduct(rawProduct({ availabilityStatus: undefined })).availabilityStatus).toBeNull();
    expect(toProduct(rawProduct({ thumbnail: undefined })).thumbnail).toBe("");
    expect(toProduct(rawProduct({ brand: undefined })).brand).toBe("");
  });

  it("defaults the app-only fields", () => {
    const product = toProduct(rawProduct());
    expect(product.variations).toEqual([]);
    expect(product.requiresSpecialHandling).toBe(false);
  });
});

describe("toProductPage", () => {
  it("maps the page wrapper and each product", () => {
    const page = toProductPage({
      products: [
        rawProduct(),
        rawProduct({ id: 2, title: "Second", availabilityStatus: "In Stock" }),
      ],
      total: 194,
      skip: 12,
      limit: 12,
    });

    expect(page.total).toBe(194);
    expect(page.skip).toBe(12);
    expect(page.limit).toBe(12);
    expect(page.products.map((product) => product.id)).toEqual([1, 2]);
    expect(page.products[1]?.availabilityStatus).toBe("In Stock");
  });
});

describe("toCategories", () => {
  it("keeps only the slug, name and url fields", () => {
    const categories = toCategories([
      {
        slug: "beauty",
        name: "Beauty",
        url: "https://dummyjson.com/products/category/beauty",
        extra: 1,
      },
    ]);

    expect(categories).toEqual([
      { slug: "beauty", name: "Beauty", url: "https://dummyjson.com/products/category/beauty" },
    ]);
    expect(Object.keys(categories[0] ?? {}).sort()).toEqual(["name", "slug", "url"]);
  });
});
