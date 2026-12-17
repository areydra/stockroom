// @vitest-environment node
import { describe, expect, it } from "vitest";

import { makeStore } from "@/store";
import type { Product } from "@/types/product.types";

import { patchProductCreate, patchProductDelete, patchProductUpdate } from "./cache-patch";
import { productsApi } from "./products-api";

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    title: "Essence Mascara Lash Princess",
    description: "A volumising mascara that lifts lashes for a dramatic look all day.",
    category: "beauty",
    price: 9.99,
    discountPercentage: 7.17,
    rating: 4.94,
    stock: 5,
    brand: "Essence",
    sku: "SKU-BE-0001",
    weight: 2,
    dimensions: { width: 15, height: 13, depth: 22 },
    availabilityStatus: "Low Stock",
    thumbnail: "",
    variations: [],
    requiresSpecialHandling: false,
    ...overrides,
  };
}

function page(products: Product[], total = 20) {
  return { products, total, skip: 0, limit: 12 };
}

async function seed(store: ReturnType<typeof makeStore>) {
  const first = product();
  const second = product({ id: 2, title: "Apple iPhone 15 Pro", category: "smartphones" });
  await store.dispatch(
    productsApi.util.upsertQueryData("getProducts", { limit: 12 }, page([first, second])),
  );
  await store.dispatch(
    productsApi.util.upsertQueryData(
      "searchProducts",
      { q: "essence", limit: 0 },
      page([first], 1),
    ),
  );
  await store.dispatch(
    productsApi.util.upsertQueryData(
      "getProductsByCategory",
      { slug: "beauty", limit: 12 },
      page([first], 1),
    ),
  );
}

describe("patchProductUpdate", () => {
  it("updates matching rows in place across cached lists and undo restores them", async () => {
    const store = makeStore();
    await seed(store);
    const next = product({ title: "Renamed", price: 12.5 });

    const patch = patchProductUpdate(store, next);

    const list = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(list?.products[0]).toEqual(next);
    expect(list?.products).toHaveLength(2);
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState()).data
        ?.products[0]?.title,
    ).toBe("Renamed");
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.products[0]?.title,
    ).toBe("Renamed");

    patch.undo();
    const restored = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(restored?.products[0]?.title).toBe("Essence Mascara Lash Princess");
  });

  it("removes a row from category caches whose slug no longer matches and decrements total", async () => {
    const store = makeStore();
    await seed(store);
    const moved = product({ category: "smartphones" });

    const patch = patchProductUpdate(store, moved);
    const category = productsApi.endpoints.getProductsByCategory.select({
      slug: "beauty",
      limit: 12,
    })(store.getState()).data;
    expect(category?.products).toHaveLength(0);
    expect(category?.total).toBe(0);

    patch.undo();
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.products,
    ).toHaveLength(1);
  });
});

describe("patchProductDelete", () => {
  it("removes the product from every cached list and undo restores row, total and position", async () => {
    const store = makeStore();
    await seed(store);

    const patch = patchProductDelete(store, 1);
    const list = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(list?.products.map((item) => item.id)).toEqual([2]);
    expect(list?.total).toBe(19);
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState()).data
        ?.total,
    ).toBe(0);

    patch.undo();
    const restored = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(restored?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(restored?.total).toBe(20);
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.total,
    ).toBe(1);
  });

  it("handles negative session ids in update and delete patches", async () => {
    const store = makeStore();
    await seed(store);
    const local = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });
    const created = patchProductCreate(store, local);
    const updated = product({ ...local, title: "Renamed local", isSessionLocal: true });
    const update = patchProductUpdate(store, updated);

    const afterUpdate = productsApi.endpoints.getProducts.select({ limit: 12 })(
      store.getState(),
    ).data;
    expect(afterUpdate?.products[0]).toEqual(updated);
    expect(afterUpdate?.products[0]?.isSessionLocal).toBe(true);

    const removal = patchProductDelete(store, -1);
    const afterDelete = productsApi.endpoints.getProducts.select({ limit: 12 })(
      store.getState(),
    ).data;
    expect(afterDelete?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(afterDelete?.total).toBe(20);

    removal.undo();
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data?.products[0]
        ?.title,
    ).toBe("Renamed local");
    update.undo();
    created.undo();
  });
});

describe("patchProductCreate", () => {
  it("prepends the session product to the default page without dropping cached rows and increments total", async () => {
    const store = makeStore();
    await seed(store);
    const created = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });

    const patch = patchProductCreate(store, created);

    const list = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(list?.products.map((item) => item.id)).toEqual([-1, 1, 2]);
    expect(list?.total).toBe(21);
    expect(list?.skip).toBe(0);
    expect(list?.limit).toBe(12);
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState()).data
        ?.products,
    ).toHaveLength(1);
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.products,
    ).toHaveLength(1);

    patch.undo();
    const restored = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(restored?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(restored?.total).toBe(20);
  });

  it("is a no-op when the id is already present in the cached page", async () => {
    const store = makeStore();
    await seed(store);
    const created = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });
    patchProductCreate(store, created);

    const second = patchProductCreate(store, created);
    const list = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(list?.products.filter((item) => item.id === -1)).toHaveLength(1);
    expect(list?.total).toBe(21);

    second.undo();
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data?.total,
    ).toBe(21);
  });

  it("returns a no-op undo when no default getProducts page is cached or only sorted pages exist", async () => {
    const store = makeStore();
    const created = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });

    expect(() => patchProductCreate(store, created).undo()).not.toThrow();

    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProducts",
        { limit: 12, skip: 0, sortBy: "price", order: "asc" },
        page([product()]),
      ),
    );
    patchProductCreate(store, created);
    expect(
      productsApi.endpoints.getProducts
        .select({ limit: 12, skip: 0, sortBy: "price", order: "asc" })(store.getState())
        .data?.products.map((item) => item.id),
    ).toEqual([1]);
  });
});
