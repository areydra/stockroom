// @vitest-environment node
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { API_ORIGIN, getRequestRecords, PRODUCT_BY_ID_PATH } from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import type { CreateProductRequest, RawProduct } from "@/types/product.types";

import {
  productsApi,
  toCategories,
  toDeleteProductResponse,
  toProduct,
  toProductPage,
  toUpdateProductResponse,
} from "./products-api";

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

describe("toDeleteProductResponse", () => {
  it("keeps only id and title and falls back to the requested id", () => {
    expect(
      toDeleteProductResponse(
        {
          id: 7,
          title: "Gaming Laptop Pro",
          reviews: [{ reviewerEmail: "secret@example.com" }],
          other: "ignored",
        },
        7,
      ),
    ).toEqual({ id: 7, title: "Gaming Laptop Pro" });
    expect(toDeleteProductResponse({ title: "Missing id" }, 9)).toEqual({
      id: 9,
      title: "Missing id",
    });
    expect(toDeleteProductResponse({}, 5)).toEqual({ id: 5, title: "" });
    expect(toDeleteProductResponse({ id: 7, title: 42 }, 7)).toEqual({ id: 7, title: "" });
  });
});

describe("getProduct", () => {
  it("fetches GET /products/{id} and maps the raw product through toProduct", async () => {
    const store = makeStore();
    const product = await store.dispatch(productsApi.endpoints.getProduct.initiate(1)).unwrap();

    expect(product).toMatchObject({
      id: 1,
      title: "Essence Mascara Lash Princess",
      sku: "SKU-BE-0001",
      variations: [],
      requiresSpecialHandling: false,
    });
    expect(product).not.toHaveProperty("reviews");
    expect(getRequestRecords()).toEqual([{ method: "GET", pathname: "/products/1", search: "" }]);
  });

  it("normalizes a missing single product as an HTTP error", async () => {
    server.use(
      http.get(PRODUCT_BY_ID_PATH, () =>
        HttpResponse.json({ message: "Product with id '99999' not found" }, { status: 404 }),
      ),
    );
    const store = makeStore();
    const request = store.dispatch(productsApi.endpoints.getProduct.initiate(99999));

    await expect(request.unwrap()).rejects.toMatchObject({ kind: "http", status: 404 });
  });
});

describe("toUpdateProductResponse", () => {
  it("normalizes the sparse PUT echo without requiring dimensions or sku", () => {
    expect(
      toUpdateProductResponse(
        { id: 1, title: "Test", price: 12.5, reviews: [{ reviewerEmail: "secret@example.com" }] },
        1,
        {
          title: "Fallback title",
          brand: "Essence",
          category: "beauty",
          description: "A long enough description.",
          price: 9.99,
          stock: 5,
          discountPercentage: 0,
          variations: [],
          weight: 1,
          dimensions: { width: 1, height: 2, depth: 3 },
          requiresSpecialHandling: false,
        },
      ),
    ).toEqual({ id: 1, title: "Test", price: 12.5 });
    expect(
      toUpdateProductResponse({}, 4, {
        title: "Fallback title",
        brand: "Essence",
        category: "beauty",
        description: "A long enough description.",
        price: 9.99,
        stock: 5,
        discountPercentage: 0,
        variations: [],
        weight: 1,
        dimensions: { width: 1, height: 2, depth: 3 },
        requiresSpecialHandling: false,
      }),
    ).toEqual({ id: 4, title: "Fallback title", price: 9.99 });
  });
});

const CREATE_REQUEST: CreateProductRequest = {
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

function dispatchCreate(store: ReturnType<typeof makeStore>) {
  return store.dispatch(productsApi.endpoints.createProduct.initiate({ request: CREATE_REQUEST }));
}

describe("createProduct", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts the validated request body and accepts the partial 201 echo as ok", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    const store = makeStore();
    const subscription = dispatchCreate(store);

    expect(await subscription.unwrap()).toEqual({ ok: true });
    expect(getRequestRecords()).toEqual([
      { method: "POST", pathname: "/products/add", search: "", body: CREATE_REQUEST },
    ]);
  });

  it("treats any 2xx response with an empty or non-JSON body as success", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    server.use(
      http.post(`${API_ORIGIN}/products/add`, () => new HttpResponse("", { status: 201 })),
    );
    const first = dispatchCreate(makeStore());
    expect(await first.unwrap()).toEqual({ ok: true });

    server.use(
      http.post(`${API_ORIGIN}/products/add`, () => new HttpResponse("not json", { status: 200 })),
    );
    const second = dispatchCreate(makeStore());
    expect(await second.unwrap()).toEqual({ ok: true });
  });

  it("draws the simulated failure before any network call", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const subscription = dispatchCreate(makeStore());

    await expect(subscription.unwrap()).rejects.toEqual({ kind: "simulated" });
    expect(getRequestRecords()).toEqual([]);
  });

  it("normalizes non-2xx and network failures", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    server.use(
      http.post(`${API_ORIGIN}/products/add`, () => new HttpResponse(null, { status: 500 })),
    );
    const httpFailure = dispatchCreate(makeStore());
    await expect(httpFailure.unwrap()).rejects.toEqual({ kind: "http", status: 500 });

    server.use(http.post(`${API_ORIGIN}/products/add`, () => HttpResponse.error()));
    const networkFailure = dispatchCreate(makeStore());
    await expect(networkFailure.unwrap()).rejects.toMatchObject({ kind: "network" });
  });
});
