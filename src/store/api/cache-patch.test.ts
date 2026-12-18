// @vitest-environment node
import { describe, expect, it } from "vitest";

import { makeStore } from "@/store";
import type { AppStore } from "@/store";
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

  it("updates an existing single-product detail cache entry and undo restores it", async () => {
    const store = makeStore();
    await seed(store);
    const initial = product();
    await store.dispatch(productsApi.util.upsertQueryData("getProduct", 1, initial));
    const next = product({ title: "Renamed detail", price: 12.5 });

    const patch = patchProductUpdate(store, next);

    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data).toEqual(next);
    patch.undo();
    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data).toEqual(initial);
  });

  it("does not create a single-product detail cache entry when none exists", async () => {
    const store = makeStore();
    await seed(store);
    const next = product({ title: "Renamed without detail" });

    const patch = patchProductUpdate(store, next);

    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data).toBeUndefined();
    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).status).toBe(
      "uninitialized",
    );
    patch.undo();
    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).status).toBe(
      "uninitialized",
    );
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
    ).toEqual([product()]);
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.total,
    ).toBe(1);
  });

  it("skips cached lists without the row and undo restores every affected list", async () => {
    const store = makeStore();
    await seed(store);
    const second = product({
      id: 2,
      title: "Apple iPhone 15 Pro",
      category: "smartphones",
    });
    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProductsByCategory",
        { slug: "smartphones", limit: 12 },
        page([second], 1),
      ),
    );
    const next = product({ title: "Renamed", price: 12.5 });

    const patch = patchProductUpdate(store, next);

    const defaults = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(defaults?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(defaults?.products[0]).toEqual(next);
    expect(defaults?.products[1]).toEqual(second);
    expect(defaults?.total).toBe(20);
    const search = productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(
      store.getState(),
    ).data;
    expect(search?.products[0]).toEqual(next);
    expect(search?.total).toBe(1);
    const category = productsApi.endpoints.getProductsByCategory.select({
      slug: "beauty",
      limit: 12,
    })(store.getState()).data;
    expect(category?.products[0]).toEqual(next);
    expect(category?.total).toBe(1);
    const untouched = productsApi.endpoints.getProductsByCategory.select({
      slug: "smartphones",
      limit: 12,
    })(store.getState()).data;
    expect(untouched?.products).toEqual([second]);
    expect(untouched?.total).toBe(1);

    patch.undo();
    expect(productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data).toEqual(
      page([product(), second], 20),
    );
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState())
        .data,
    ).toEqual(page([product()], 1));
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([product()], 1));
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "smartphones", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([second], 1));
  });

  it("returns a safe no-op undo when the row is absent from every cached list", async () => {
    const store = makeStore();
    await seed(store);
    const patch = patchProductUpdate(store, product({ id: 404, title: "Ghost product" }));

    const before = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(before?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(before?.total).toBe(20);
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState()).data
        ?.products[0]?.title,
    ).toBe("Essence Mascara Lash Princess");
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data?.products[0]?.title,
    ).toBe("Essence Mascara Lash Princess");

    expect(() => patch.undo()).not.toThrow();
    expect(
      productsApi.endpoints.getProducts
        .select({ limit: 12 })(store.getState())
        .data?.products.map((item) => item.id),
    ).toEqual([1, 2]);
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data?.total,
    ).toBe(20);
  });
});

describe("patchProductDelete", () => {
  it("removes the product from every cached list and undo restores row, total and position", async () => {
    const store = makeStore();
    await seed(store);
    const second = product({ id: 2, title: "Apple iPhone 15 Pro", category: "smartphones" });
    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProductsByCategory",
        { slug: "smartphones", limit: 12 },
        page([second], 1),
      ),
    );

    const patch = patchProductDelete(store, 1);
    const list = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(list?.products.map((item) => item.id)).toEqual([2]);
    expect(list?.total).toBe(19);
    const search = productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(
      store.getState(),
    ).data;
    expect(search?.products).toEqual([]);
    expect(search?.total).toBe(0);
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([], 0));
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "smartphones", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([second], 1));

    patch.undo();
    const restored = productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data;
    expect(restored?.products.map((item) => item.id)).toEqual([1, 2]);
    expect(restored?.total).toBe(20);
    expect(
      productsApi.endpoints.searchProducts.select({ q: "essence", limit: 0 })(store.getState())
        .data,
    ).toEqual(page([product()], 1));
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "beauty", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([product()], 1));
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "smartphones", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([second], 1));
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

  it("keeps a list total at zero when deleting a row from a cache already at zero", async () => {
    const store = makeStore();
    const item = product({ id: 5, title: "Floor Probe", category: "groceries" });
    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProductsByCategory",
        { slug: "groceries", limit: 12 },
        page([item], 0),
      ),
    );

    const patch = patchProductDelete(store, 5);
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "groceries", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([], 0));

    patch.undo();
    expect(
      productsApi.endpoints.getProductsByCategory.select({ slug: "groceries", limit: 12 })(
        store.getState(),
      ).data,
    ).toEqual(page([item], 0));
  });

  it("returns a safe no-op undo when deleting an id that is cached nowhere", async () => {
    const store = makeStore();
    await seed(store);

    const patch = patchProductDelete(store, 999);
    expect(
      productsApi.endpoints.getProducts
        .select({ limit: 12 })(store.getState())
        .data?.products.map((item) => item.id),
    ).toEqual([1, 2]);
    expect(() => patch.undo()).not.toThrow();
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12 })(store.getState()).data?.total,
    ).toBe(20);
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
    const sortedPatch = patchProductCreate(store, created);
    expect(
      productsApi.endpoints.getProducts
        .select({ limit: 12, skip: 0, sortBy: "price", order: "asc" })(store.getState())
        .data?.products.map((item) => item.id),
    ).toEqual([1]);
    expect(() => sortedPatch.undo()).not.toThrow();
    expect(
      productsApi.endpoints.getProducts
        .select({ limit: 12, skip: 0, sortBy: "price", order: "asc" })(store.getState())
        .data?.products.map((item) => item.id),
    ).toEqual([1]);
  });

  it("prepends only to the default page and ignores limit, skip, sort and order variants", async () => {
    const store = makeStore();
    const first = product();
    const second = product({ id: 2, title: "Apple iPhone 15 Pro", category: "smartphones" });
    const local = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });
    await store.dispatch(
      productsApi.util.upsertQueryData("getProducts", { limit: 0 }, page([first], 1)),
    );
    await store.dispatch(
      productsApi.util.upsertQueryData("getProducts", { limit: 12, skip: 12 }, page([second], 20)),
    );
    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProducts",
        { limit: 12, skip: 0, sortBy: "price" },
        page([first], 20),
      ),
    );
    await store.dispatch(
      productsApi.util.upsertQueryData(
        "getProducts",
        { limit: 12, skip: 0, order: "asc" },
        page([first], 20),
      ),
    );
    await store.dispatch(
      productsApi.util.upsertQueryData("getProducts", { limit: 12, skip: 0 }, page([first], 20)),
    );

    const patch = patchProductCreate(store, local);

    const defaults = productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(
      store.getState(),
    ).data;
    expect(defaults?.products.map((item) => item.id)).toEqual([-1, 1]);
    expect(defaults?.total).toBe(21);
    expect(productsApi.endpoints.getProducts.select({ limit: 0 })(store.getState()).data).toEqual(
      page([first], 1),
    );
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12, skip: 12 })(store.getState()).data,
    ).toEqual(page([second], 20));
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12, skip: 0, sortBy: "price" })(
        store.getState(),
      ).data,
    ).toEqual(page([first], 20));
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12, skip: 0, order: "asc" })(
        store.getState(),
      ).data,
    ).toEqual(page([first], 20));

    patch.undo();
    expect(
      productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(store.getState()).data,
    ).toEqual(page([first], 20));
  });
});

describe("cached list scanning", () => {
  it("ignores non-list queries, empty entries and malformed page data", () => {
    const local = product({ id: -1, sku: "BEA-BRD-PRO-001", isSessionLocal: true });
    const store = {
      getState: () => ({
        api: {
          queries: {
            emptyEntry: undefined,
            categories: { endpointName: "getCategories", originalArgs: undefined, data: [] },
            nullData: {
              endpointName: "getProducts",
              originalArgs: { limit: 12 },
              data: null,
            },
            stringData: {
              endpointName: "getProducts",
              originalArgs: { limit: 12 },
              data: "bad payload",
            },
            nonArrayProducts: {
              endpointName: "getProducts",
              originalArgs: { limit: 12 },
              data: { products: "nope", total: 0 },
            },
            nonNumberTotal: {
              endpointName: "getProducts",
              originalArgs: { limit: 12 },
              data: { products: [], total: "0" },
            },
          },
        },
      }),
      dispatch: () => {
        throw new Error("No cached list entry should be dispatched");
      },
    } as unknown as AppStore;

    expect(() => patchProductUpdate(store, product()).undo()).not.toThrow();
    expect(() => patchProductCreate(store, local).undo()).not.toThrow();
    expect(() => patchProductDelete(store, 1).undo()).not.toThrow();
  });
});
