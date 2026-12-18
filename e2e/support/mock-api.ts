import { CATEGORY_FIXTURES } from "../../src/testing/fixtures/categories";
import { PRODUCT_FIXTURES } from "../../src/testing/fixtures/products";

import type { RawProduct } from "../../src/types/product.types";
import type { Page } from "@playwright/test";

export type ApiRequestRecord = {
  method: string;
  pathname: string;
  search: string;
  body?: Record<string, unknown>;
};

export type MockApiOptions = {
  mutationDelayMs?: number;
  readDelayMs?: number;
  page2SingleRow?: boolean;
};

export type MockApiControls = {
  records: ApiRequestRecord[];
  mutationDelayMs: number;
  page2SingleRow: boolean;
  reset(): void;
};

const TINY_GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");

function parseNumber(value: string | null, fallback: number, min: number): number {
  if (value === null) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.trunc(parsed);
}

function isSortField(value: string | null): value is "price" | "title" | "rating" {
  return value === "price" || value === "title" || value === "rating";
}

function compareFor(a: RawProduct, b: RawProduct, sortBy: "price" | "title" | "rating"): number {
  if (sortBy === "title") return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  const aValue = sortBy === "price" ? a.price : a.rating;
  const bValue = sortBy === "price" ? b.price : b.rating;
  return aValue - bValue;
}

function sortList(products: RawProduct[], params: URLSearchParams): RawProduct[] {
  const sortBy = params.get("sortBy");
  const order = params.get("order");
  if (!isSortField(sortBy) || (order !== "asc" && order !== "desc")) {
    return [...products];
  }
  const direction = order === "desc" ? -1 : 1;
  return [...products].sort((a, b) => {
    const comparison = compareFor(a, b, sortBy);
    if (comparison !== 0) return comparison * direction;
    return a.id - b.id;
  });
}

function paginate(products: RawProduct[], params: URLSearchParams) {
  const limit = parseNumber(params.get("limit"), 12, 0);
  const skip = parseNumber(params.get("skip"), 0, 0);
  if (limit === 0) {
    return { products, total: products.length, skip: 0, limit: 0 };
  }
  return {
    products: products.slice(skip, skip + limit),
    total: products.length,
    skip,
    limit,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

export async function installMockApi(
  page: Page,
  options: MockApiOptions = {},
): Promise<MockApiControls> {
  await page.bringToFront();
  let products = PRODUCT_FIXTURES.map((product) => ({ ...product }));
  const controls: MockApiControls = {
    records: [],
    mutationDelayMs: options.mutationDelayMs ?? 500,
    page2SingleRow: options.page2SingleRow ?? false,
    reset() {
      products = PRODUCT_FIXTURES.map((product) => ({ ...product }));
      controls.records.length = 0;
    },
  };

  await page.route("**/_next/image**", (route) =>
    route.fulfill({ status: 200, contentType: "image/gif", body: TINY_GIF }),
  );

  await page.route("https://cdn.dummyjson.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/gif", body: TINY_GIF }),
  );

  await page.route("https://dummyjson.com/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const readDelayMs = options.readDelayMs ?? 120;
    const record: ApiRequestRecord = {
      method,
      pathname: url.pathname,
      search: url.search,
    };

    if (method === "PUT" && /^\/products\/\d+$/.test(url.pathname)) {
      const body = (await request.postDataJSON()) as Record<string, unknown>;
      record.body = body;
      controls.records.push(record);
      const id = Number(url.pathname.split("/").pop());
      await delay(controls.mutationDelayMs);
      const existing = products.find((product) => product.id === id);
      if (!existing) {
        await route.fulfill(jsonResponse(404, { message: `Product with id '${id}' not found` }));
        return;
      }
      Object.assign(existing, body);
      await route.fulfill(
        jsonResponse(200, {
          id,
          title: typeof body.title === "string" ? body.title : existing.title,
          price: typeof body.price === "number" ? body.price : existing.price,
        }),
      );
      return;
    }

    if (method === "DELETE" && /^\/products\/\d+$/.test(url.pathname)) {
      controls.records.push(record);
      const id = Number(url.pathname.split("/").pop());
      await delay(controls.mutationDelayMs);
      const existing = products.find((product) => product.id === id);
      if (!existing) {
        await route.fulfill(jsonResponse(404, { message: `Product with id '${id}' not found` }));
        return;
      }
      const { title } = existing;
      products = products.filter((product) => product.id !== id);
      await route.fulfill(jsonResponse(200, { id, title }));
      return;
    }

    if (method === "POST" && url.pathname === "/products/add") {
      const body = (await request.postDataJSON()) as Record<string, unknown>;
      record.body = body;
      controls.records.push(record);
      await delay(controls.mutationDelayMs);
      await route.fulfill(
        jsonResponse(201, {
          id: 195,
          title: typeof body.title === "string" ? body.title : "",
          price: typeof body.price === "number" ? body.price : 0,
        }),
      );
      return;
    }

    controls.records.push(record);

    if (method === "GET") await delay(readDelayMs);

    if (method === "GET" && /^\/products\/\d+$/.test(url.pathname)) {
      const id = Number(url.pathname.split("/").pop());
      const existing = products.find((product) => product.id === id);
      if (!existing) {
        await route.fulfill(jsonResponse(404, { message: `Product with id '${id}' not found` }));
        return;
      }
      await route.fulfill(jsonResponse(200, existing));
      return;
    }

    if (method === "GET" && url.pathname === "/products/categories") {
      await route.fulfill(jsonResponse(200, CATEGORY_FIXTURES));
      return;
    }

    if (method === "GET" && url.pathname === "/products/search") {
      const params = url.searchParams;
      const query = (params.get("q") ?? "").trim().toLowerCase();
      const matched = products.filter((product) => product.title.toLowerCase().includes(query));
      await route.fulfill(jsonResponse(200, paginate(matched, params)));
      return;
    }

    if (method === "GET" && url.pathname.startsWith("/products/category/")) {
      const slug = decodeURIComponent(url.pathname.slice("/products/category/".length));
      const matched = products.filter((product) => product.category === slug);
      await route.fulfill(jsonResponse(200, paginate(matched, url.searchParams)));
      return;
    }

    if (method === "GET" && url.pathname === "/products") {
      const params = url.searchParams;
      const skip = parseNumber(params.get("skip"), 0, 0);
      if (controls.page2SingleRow && skip === 12) {
        await route.fulfill(
          jsonResponse(200, {
            products: products.slice(12, 13),
            total: 13,
            skip: 12,
            limit: 12,
          }),
        );
        return;
      }
      const sorted = sortList(products, params);
      await route.fulfill(jsonResponse(200, paginate(sorted, params)));
      return;
    }

    await route.fulfill(jsonResponse(404, { message: "Unhandled mock API route" }));
  });

  page.on("request", (request) => {
    if (request.url().includes("dummyjson") || request.url().includes("_next/image")) return;
    if (urlIsExternal(request.url())) {
      throw new Error(`Unexpected external request: ${request.url()}`);
    }
  });

  return controls;
}

function urlIsExternal(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.hostname !== "127.0.0.1" && url.hostname !== "localhost";
  } catch {
    return false;
  }
}

export async function setRandom(page: Page, value: number): Promise<void> {
  await page.evaluate((fixed) => {
    Math.random = () => fixed;
  }, value);
}

export async function gotoApp(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.bringToFront();
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => document.visibilityState === "visible");
}
