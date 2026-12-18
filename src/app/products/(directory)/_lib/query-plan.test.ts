import { describe, expect, it } from "vitest";

import type { FiltersState, Product, SortValue } from "@/types/product.types";

import { applyClientStage, buildQueryPlan, toFullListPlan, type QueryPlan } from "./query-plan";

function filters(overrides: Partial<FiltersState> = {}): FiltersState {
  return { search: "", category: null, sort: null, page: 1, ...overrides };
}

function product(overrides: Partial<Product> & { id: number }): Product {
  return {
    title: `Product ${overrides.id}`,
    description: "A description long enough for the fixture.",
    category: "beauty",
    price: 10,
    discountPercentage: 0,
    rating: 3,
    stock: 5,
    brand: "Brand",
    sku: "SKU-AA-0001",
    weight: 1,
    dimensions: { width: 1, height: 1, depth: 1 },
    availabilityStatus: "In Stock",
    thumbnail: "",
    variations: [],
    requiresSpecialHandling: false,
    ...overrides,
  };
}

describe("buildQueryPlan: server cases", () => {
  it("uses the default list for no search, no category and default sort", () => {
    expect(buildQueryPlan(filters())).toEqual({
      endpoint: "getProducts",
      args: { limit: 12, skip: 0 },
      mode: "server",
    });
    expect(buildQueryPlan(filters({ page: 3 }))).toEqual({
      endpoint: "getProducts",
      args: { limit: 12, skip: 24 },
      mode: "server",
    });
  });

  it("uses the search endpoint for search only, with the trimmed query", () => {
    expect(buildQueryPlan(filters({ search: "  phone  ", page: 2 }))).toEqual({
      endpoint: "searchProducts",
      args: { q: "phone", limit: 12, skip: 12 },
      mode: "server",
    });
    expect(buildQueryPlan(filters({ search: "phone" })).args).not.toHaveProperty("sortBy");
    expect(buildQueryPlan(filters({ search: "phone" })).args).not.toHaveProperty("order");
  });

  it("uses the category endpoint for category only", () => {
    expect(buildQueryPlan(filters({ category: "smartphones" }))).toEqual({
      endpoint: "getProductsByCategory",
      args: { slug: "smartphones", limit: 12, skip: 0 },
      mode: "server",
    });
    expect(buildQueryPlan(filters({ category: "smartphones" })).args).not.toHaveProperty("sortBy");
    expect(buildQueryPlan(filters({ category: "smartphones" })).args).not.toHaveProperty("order");
  });

  it("treats all and whitespace categories as no category", () => {
    expect(buildQueryPlan(filters({ category: "all" }))).toEqual({
      endpoint: "getProducts",
      args: { limit: 12, skip: 0 },
      mode: "server",
    });
    expect(buildQueryPlan(filters({ category: "   " }))).toEqual({
      endpoint: "getProducts",
      args: { limit: 12, skip: 0 },
      mode: "server",
    });
  });

  it("uses server sort for sort only and maps every sort value", () => {
    const expected: Record<SortValue, { sortBy: string; order: string }> = {
      price_asc: { sortBy: "price", order: "asc" },
      price_desc: { sortBy: "price", order: "desc" },
      title_asc: { sortBy: "title", order: "asc" },
      title_desc: { sortBy: "title", order: "desc" },
    };

    for (const value of Object.keys(expected) as SortValue[]) {
      expect(buildQueryPlan(filters({ sort: value, page: 2 }))).toEqual({
        endpoint: "getProducts",
        args: { limit: 12, skip: 12, ...expected[value] },
        mode: "server",
      });
    }
  });
});

describe("buildQueryPlan: client cases", () => {
  it("uses the category endpoint with limit 0 for category plus sort", () => {
    const plan = buildQueryPlan(filters({ category: "smartphones", sort: "price_desc", page: 3 }));

    expect(plan).toEqual({
      endpoint: "getProductsByCategory",
      args: { slug: "smartphones", limit: 0 },
      mode: "client",
      clientSort: { field: "price", order: "desc" },
    });
    expect(plan.args).not.toHaveProperty("skip");
    expect(plan.args).not.toHaveProperty("sortBy");
    expect(plan.clientFilter).toBeUndefined();
  });

  it("uses the search endpoint with limit 0 for search plus sort", () => {
    const plan = buildQueryPlan(filters({ search: "phone", sort: "title_asc", page: 2 }));

    expect(plan).toEqual({
      endpoint: "searchProducts",
      args: { q: "phone", limit: 0 },
      mode: "client",
      clientSort: { field: "title", order: "asc" },
    });
    expect(plan.args).not.toHaveProperty("skip");
    expect(plan.clientFilter).toBeUndefined();
  });

  it("uses the search endpoint with limit 0 and a category filter for search plus category", () => {
    const plan = buildQueryPlan(filters({ search: "phone", category: "smartphones" }));

    expect(plan).toEqual({
      endpoint: "searchProducts",
      args: { q: "phone", limit: 0 },
      mode: "client",
      clientFilter: { category: "smartphones" },
    });
    expect(plan.args).not.toHaveProperty("skip");
    expect(plan.clientSort).toBeUndefined();
  });

  it("uses the search endpoint with limit 0 for all three filters", () => {
    expect(
      buildQueryPlan(
        filters({ search: "phone", category: "smartphones", sort: "title_asc", page: 4 }),
      ),
    ).toEqual({
      endpoint: "searchProducts",
      args: { q: "phone", limit: 0 },
      mode: "client",
      clientFilter: { category: "smartphones" },
      clientSort: { field: "title", order: "asc" },
    });
  });
});

describe("toFullListPlan", () => {
  it("expands the server search plan to limit 0 and client slicing", () => {
    const original = buildQueryPlan(filters({ search: "  phone  ", page: 2 }));

    expect(toFullListPlan(original)).toEqual({
      endpoint: "searchProducts",
      args: { q: "phone", limit: 0 },
      mode: "client",
    });
  });

  it("expands the server category plan to limit 0 and client slicing", () => {
    const original = buildQueryPlan(filters({ category: "smartphones", page: 3 }));

    expect(toFullListPlan(original)).toEqual({
      endpoint: "getProductsByCategory",
      args: { slug: "smartphones", limit: 0 },
      mode: "client",
    });
  });

  it("expands the server sort plan, keeping sortBy and order without skip", () => {
    const original = buildQueryPlan(filters({ sort: "price_asc", page: 4 }));

    expect(toFullListPlan(original)).toEqual({
      endpoint: "getProducts",
      args: { limit: 0, sortBy: "price", order: "asc" },
      mode: "client",
    });
    expect(toFullListPlan(original).args).not.toHaveProperty("skip");
  });

  it("expands the default server list plan without adding sort fields", () => {
    const expanded = toFullListPlan(buildQueryPlan(filters()));

    expect(expanded).toEqual({
      endpoint: "getProducts",
      args: { limit: 0 },
      mode: "client",
    });
    expect(expanded.args).not.toHaveProperty("sortBy");
    expect(expanded.args).not.toHaveProperty("order");
  });

  it("keeps only the defined sort field for partial server plans", () => {
    const sortByOnly: QueryPlan = {
      endpoint: "getProducts",
      args: { limit: 12, skip: 0, sortBy: "price" },
      mode: "server",
    };
    expect(toFullListPlan(sortByOnly)).toEqual({
      endpoint: "getProducts",
      args: { limit: 0, sortBy: "price" },
      mode: "client",
    });

    const orderOnly: QueryPlan = {
      endpoint: "getProducts",
      args: { limit: 12, skip: 0, order: "desc" },
      mode: "server",
    };
    expect(toFullListPlan(orderOnly)).toEqual({
      endpoint: "getProducts",
      args: { limit: 0, order: "desc" },
      mode: "client",
    });
  });

  it("returns existing client-mode plans unchanged", () => {
    const plan = buildQueryPlan(
      filters({ search: "phone", category: "smartphones", sort: "title_asc", page: 4 }),
    );

    expect(toFullListPlan(plan)).toEqual(plan);
  });
});

describe("applyClientStage", () => {
  const items = [
    product({ id: 1, title: "alpha Pro", category: "smartphones", price: 30, rating: 4.5 }),
    product({ id: 2, title: "Beta", category: "laptops", price: 10, rating: 4.9 }),
    product({ id: 3, title: "Alpha air", category: "smartphones", price: 10, rating: 3.8 }),
  ];

  it("preserves API order for the default sort", () => {
    const result = applyClientStage(items, filters());
    expect(result.products.map((item) => item.id)).toEqual([1, 2, 3]);
    expect(result.total).toBe(3);
  });

  it("filters by category and reports the filtered total before slicing", () => {
    const result = applyClientStage(items, filters({ category: "smartphones" }));
    expect(result.products.map((item) => item.id)).toEqual([1, 3]);
    expect(result.total).toBe(2);
  });

  it("sorts price ascending and breaks ties by id", () => {
    const result = applyClientStage(items, filters({ category: "smartphones", sort: "price_asc" }));
    expect(result.products.map((item) => item.id)).toEqual([3, 1]);
  });

  it("sorts price descending", () => {
    expect(
      applyClientStage(items, filters({ sort: "price_desc" })).products.map((i) => i.id),
    ).toEqual([1, 2, 3]);
  });

  it("sorts titles case-insensitively and breaks ties by id", () => {
    expect(
      applyClientStage(items, filters({ sort: "title_asc" })).products.map((i) => i.id),
    ).toEqual([3, 1, 2]);
    expect(
      applyClientStage(items, filters({ sort: "title_desc" })).products.map((i) => i.id),
    ).toEqual([2, 1, 3]);
  });

  it("slices the sorted, filtered list by page", () => {
    const many = Array.from({ length: 14 }, (_, index) => product({ id: index + 1, price: index }));
    const pageTwo = applyClientStage(many, filters({ sort: "price_asc", page: 2 }));
    expect(pageTwo.total).toBe(14);
    expect(pageTwo.products.map((item) => item.id)).toEqual([13, 14]);

    const pageThree = applyClientStage(
      Array.from({ length: 14 }, (_, i) => product({ id: i + 1 })),
      {
        ...filters(),
        page: 3,
      },
    );
    expect(pageThree.products).toEqual([]);
    expect(pageThree.total).toBe(14);
  });

  it("treats all and whitespace categories as no filter in client stage", () => {
    expect(
      applyClientStage(items, filters({ category: "all" })).products.map((item) => item.id),
    ).toEqual([1, 2, 3]);
    expect(applyClientStage(items, filters({ category: "  " })).total).toBe(3);
  });

  it("returns an empty page and zero total when nothing matches", () => {
    expect(applyClientStage(items, filters({ category: "groceries" }))).toEqual({
      products: [],
      total: 0,
    });
  });
});
