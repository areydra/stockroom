import { afterEach, describe, expect, it } from "vitest";

import { CATEGORY_FIXTURES } from "../fixtures/categories";
import { PRODUCT_FIXTURES, PRODUCT_TOTAL } from "../fixtures/products";

import { API_ORIGIN, getRequestRecords, handlers, resetRequestLog } from "./handlers";

afterEach(() => {
  resetRequestLog();
});

describe("MSW contract handlers", () => {
  it("serves 24 categories and 194 product fixtures with raw PII fields", async () => {
    expect(CATEGORY_FIXTURES).toHaveLength(24);
    expect(
      CATEGORY_FIXTURES.filter((category) => category.slug.startsWith("womens-")),
    ).toHaveLength(5);
    expect(PRODUCT_FIXTURES).toHaveLength(PRODUCT_TOTAL);
    expect(JSON.stringify(PRODUCT_FIXTURES[0])).toContain("reviewerEmail");
    expect(PRODUCT_FIXTURES[0]).toHaveProperty("meta");
    expect(PRODUCT_FIXTURES[0]).toHaveProperty("dimensions");

    const categoriesResponse = await fetch(`${API_ORIGIN}/products/categories`);
    const categories = (await categoriesResponse.json()) as unknown[];
    expect(categoriesResponse.status).toBe(200);
    expect(categories).toHaveLength(24);

    const pageResponse = await fetch(`${API_ORIGIN}/products?limit=12&skip=0`);
    const page = (await pageResponse.json()) as { products: unknown[]; total: number };
    expect(pageResponse.status).toBe(200);
    expect(page.products).toHaveLength(12);
    expect(page.total).toBe(194);
  });

  it("returns 200 empty products for an unknown category slug", async () => {
    const response = await fetch(
      `${API_ORIGIN}/products/category/not-a-real-category?limit=12&skip=0`,
    );
    const body = (await response.json()) as { products: unknown[]; total: number };

    expect(response.status).toBe(200);
    expect(body.products).toEqual([]);
    expect(body.total).toBe(0);
  });

  it("returns a single product by id and 404 for unknown ids", async () => {
    const response = await fetch(`${API_ORIGIN}/products/1`);
    const product = (await response.json()) as { id: number; title: string; reviews?: unknown[] };
    expect(response.status).toBe(200);
    expect(product.id).toBe(1);
    expect(product.reviews?.length).toBeGreaterThan(0);
    expect(getRequestRecords()).toEqual([{ method: "GET", pathname: "/products/1", search: "" }]);

    resetRequestLog();
    const missing = await fetch(`${API_ORIGIN}/products/99999`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ message: "Product with id '99999' not found" });
  });

  it("records structured PUT request bodies and returns 404 for unknown ids", async () => {
    const patchResponse = await fetch(`${API_ORIGIN}/products/1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated canary", price: 12.5 }),
    });
    expect(patchResponse.status).toBe(200);
    expect(getRequestRecords()).toEqual([
      {
        method: "PUT",
        pathname: "/products/1",
        search: "",
        body: { title: "Updated canary", price: 12.5 },
      },
    ]);

    resetRequestLog();
    const missingPatch = await fetch(`${API_ORIGIN}/products/99999`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Missing" }),
    });
    expect(missingPatch.status).toBe(404);
    const missingDelete = await fetch(`${API_ORIGIN}/products/99999`, { method: "DELETE" });
    expect(missingDelete.status).toBe(404);
  });

  it("never sends sortBy or order for search and category client datasets", async () => {
    await fetch(`${API_ORIGIN}/products/search?q=phone&limit=0`);
    await fetch(`${API_ORIGIN}/products/category/smartphones?limit=0`);
    const records = getRequestRecords();

    expect(records).toHaveLength(2);
    for (const record of records) {
      expect(record.search).not.toContain("sortBy");
      expect(record.search).not.toContain("order=");
    }
  });

  it("registers only a POST handler for the add endpoint and no GET handler", () => {
    const addHandlers = handlers.filter(
      (handler) => handler.info.path === `${API_ORIGIN}/products/add`,
    );

    expect(addHandlers.map((handler) => handler.info.method)).toEqual(["POST"]);
    expect(addHandlers.some((handler) => handler.info.method === "GET")).toBe(false);
  });

  it("returns 201 with the partial echo for POST /products/add and records the body", async () => {
    const body = {
      title: "Spec Probe Widget",
      brand: "ProbeCo",
      category: "smartphones",
      description: "A sturdy probe widget for testing the create endpoint.",
      price: 19.99,
      stock: 7,
      discountPercentage: 5,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 2.5 }],
      weight: 0.5,
      dimensions: { width: 10, height: 20, depth: 30 },
      requiresSpecialHandling: false,
    };
    const response = await fetch(`${API_ORIGIN}/products/add`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const echoed = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(201);
    expect(echoed).toEqual({
      id: 195,
      title: body.title,
      price: body.price,
      stock: body.stock,
      description: body.description,
      brand: body.brand,
      category: body.category,
      discountPercentage: body.discountPercentage,
    });
    expect(getRequestRecords()).toEqual([
      { method: "POST", pathname: "/products/add", search: "", body },
    ]);
  });
});
