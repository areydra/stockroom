import { describe, expect, it } from "vitest";

import type { SortValue } from "@/types/product.types";

import { areFiltersEqual, buildProductsHref, parseUrlParams, serializeFilters } from "./url-params";

function query(queryString: string): URLSearchParams {
  return new URLSearchParams(queryString);
}

const defaults = { search: "", category: null, sort: null, page: 1 } as const;

describe("parseUrlParams", () => {
  it("reads all four values", () => {
    expect(
      parseUrlParams(query("search=phone&category=smartphones&sort=price_desc&page=2")),
    ).toEqual({
      search: "phone",
      category: "smartphones",
      sort: "price_desc",
      page: 2,
    });
  });

  it("defaults an empty query to the default filters", () => {
    expect(parseUrlParams(query(""))).toEqual(defaults);
  });

  it("trims a search value and drops a blank one", () => {
    expect(parseUrlParams(query("search=++phone++")).search).toBe("phone");
    expect(parseUrlParams(query("search=+++")).search).toBe("");
  });

  it("treats category=all as all categories", () => {
    expect(parseUrlParams(query("category=all")).category).toBeNull();
  });

  it("keeps a category slug while the category list is unavailable", () => {
    expect(parseUrlParams(query("category=smartphones")).category).toBe("smartphones");
    expect(parseUrlParams(query("category=smartphones"), null).category).toBe("smartphones");
  });

  it("drops a category slug that is not in the resolved category list", () => {
    expect(
      parseUrlParams(query("category=unknown"), ["smartphones", "laptops"]).category,
    ).toBeNull();
    expect(parseUrlParams(query("category=smartphones"), ["smartphones", "laptops"]).category).toBe(
      "smartphones",
    );
  });

  it("drops an invalid sort and keeps every valid sort", () => {
    expect(parseUrlParams(query("sort=popular")).sort).toBeNull();
    expect(parseUrlParams(query("sort=rating_desc")).sort).toBeNull();
    for (const value of ["price_asc", "price_desc", "title_asc", "title_desc"]) {
      expect(parseUrlParams(query(`sort=${value}`)).sort).toBe(value);
    }
  });

  it("falls back to page 1 for missing, non-numeric, zero, negative or fractional values", () => {
    expect(parseUrlParams(query("")).page).toBe(1);
    expect(parseUrlParams(query("page=abc")).page).toBe(1);
    expect(parseUrlParams(query("page=0")).page).toBe(1);
    expect(parseUrlParams(query("page=-3")).page).toBe(1);
    expect(parseUrlParams(query("page=2.5")).page).toBe(1);
    expect(parseUrlParams(query("page=02")).page).toBe(2);
  });

  it("ignores any parameter outside the four-parameter contract", () => {
    expect(parseUrlParams(query("search=phone&viewMode=cards&limit=12&page=2"))).toEqual({
      search: "phone",
      category: null,
      sort: null,
      page: 2,
    });
  });
});

describe("serializeFilters", () => {
  it("writes the four parameters in the fixed order", () => {
    expect(
      serializeFilters({
        search: "phone",
        category: "smartphones",
        sort: "price_desc",
        page: 2,
      }),
    ).toBe("search=phone&category=smartphones&sort=price_desc&page=2");
  });

  it("always writes page and omits empty defaults", () => {
    expect(serializeFilters({ ...defaults })).toBe("page=1");
    expect(serializeFilters({ ...defaults, category: "laptops", page: 3 })).toBe(
      "category=laptops&page=3",
    );
    expect(serializeFilters({ ...defaults, sort: "title_asc" })).toBe("sort=title_asc&page=1");
  });

  it("encodes reserved characters with URLSearchParams", () => {
    expect(serializeFilters({ ...defaults, search: "a&b c" })).toBe("search=a%26b+c&page=1");
  });

  it("normalises search and page while serialising", () => {
    expect(serializeFilters({ ...defaults, search: "  phone  ", page: 0 })).toBe(
      "search=phone&page=1",
    );
    expect(serializeFilters({ ...defaults, page: 2.5 })).toBe("page=1");
  });

  it("drops an unrecognised sort value", () => {
    const bogus = "popular" as SortValue;
    expect(serializeFilters({ ...defaults, sort: bogus })).toBe("page=1");
  });

  it("round-trips through parseUrlParams", () => {
    const source = "search=apple+phone&category=smartphones&sort=title_asc&page=4";
    const parsed = parseUrlParams(query(source));
    expect(serializeFilters(parsed)).toBe(source);
    expect(parseUrlParams(query(serializeFilters(parsed)))).toEqual(parsed);
  });
});

describe("buildProductsHref", () => {
  it("prefixes the canonical query with /products", () => {
    expect(buildProductsHref({ ...defaults })).toBe("/products?page=1");
    expect(buildProductsHref({ ...defaults, search: "phone" })).toBe(
      "/products?search=phone&page=1",
    );
  });
});

describe("areFiltersEqual", () => {
  it("is true only when all four values match", () => {
    expect(areFiltersEqual({ ...defaults }, { ...defaults })).toBe(true);
    expect(areFiltersEqual({ ...defaults }, { ...defaults, search: "phone" })).toBe(false);
    expect(areFiltersEqual({ ...defaults }, { ...defaults, category: "beauty" })).toBe(false);
    expect(areFiltersEqual({ ...defaults }, { ...defaults, sort: "title_asc" })).toBe(false);
    expect(areFiltersEqual({ ...defaults }, { ...defaults, page: 2 })).toBe(false);
  });
});
