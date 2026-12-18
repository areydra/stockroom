import { http, HttpResponse } from "msw";

import type { RawProduct } from "@/types/product.types";

import { CATEGORY_FIXTURES } from "../fixtures/categories";
import { PRODUCT_FIXTURES } from "../fixtures/products";

export const API_ORIGIN = "https://dummyjson.com";
export const PRODUCT_BY_ID_PATH = /^https:\/\/dummyjson\.com\/products\/\d+$/;

export type RequestRecord = {
  method: string;
  pathname: string;
  search: string;
  body?: unknown;
};

const requestLog: string[] = [];
const requestRecords: RequestRecord[] = [];

export function recordRequest(request: Request, body?: unknown): void {
  const url = new URL(request.url);
  requestLog.push(`${request.method} ${url.pathname}${url.search}`);
  requestRecords.push({
    method: request.method,
    pathname: url.pathname,
    search: url.search,
    ...(body !== undefined ? { body } : {}),
  });
}

export function getRequestLog(): readonly string[] {
  return requestLog;
}

export function getRequestRecords(): readonly RequestRecord[] {
  return requestRecords;
}

export function resetRequestLog(): void {
  requestLog.length = 0;
  requestRecords.length = 0;
}

function parseNumber(value: string | null, fallback: number, min: number): number {
  if (value === null) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.trunc(parsed);
}

function paginate(products: readonly RawProduct[], params: URLSearchParams) {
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

function isSortField(value: string | null): value is "price" | "title" | "rating" {
  return value === "price" || value === "title" || value === "rating";
}

function compareFor(a: RawProduct, b: RawProduct, sortBy: "price" | "title" | "rating"): number {
  if (sortBy === "title") return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  const aValue = sortBy === "price" ? a.price : a.rating;
  const bValue = sortBy === "price" ? b.price : b.rating;
  return aValue - bValue;
}

function sortList(products: readonly RawProduct[], params: URLSearchParams): RawProduct[] {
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

export const handlers = [
  http.get(`${API_ORIGIN}/products/categories`, ({ request }) => {
    recordRequest(request);
    return HttpResponse.json(CATEGORY_FIXTURES);
  }),
  http.get(`${API_ORIGIN}/products/search`, ({ request }) => {
    recordRequest(request);
    const params = new URL(request.url).searchParams;
    const query = (params.get("q") ?? "").trim().toLowerCase();
    const matched = PRODUCT_FIXTURES.filter((product) =>
      product.title.toLowerCase().includes(query),
    );
    return HttpResponse.json(paginate(matched, params));
  }),
  http.get(`${API_ORIGIN}/products/category/:slug`, ({ request, params }) => {
    recordRequest(request);
    const slug = params.slug;
    const searchParams = new URL(request.url).searchParams;
    const matched = PRODUCT_FIXTURES.filter((product) => product.category === slug);
    return HttpResponse.json(paginate(matched, searchParams));
  }),
  http.get(`${API_ORIGIN}/products`, ({ request }) => {
    recordRequest(request);
    const params = new URL(request.url).searchParams;
    const sorted = sortList(PRODUCT_FIXTURES, params);
    return HttpResponse.json(paginate(sorted, params));
  }),
  http.get(PRODUCT_BY_ID_PATH, ({ request }) => {
    recordRequest(request);
    const id = Number(new URL(request.url).pathname.split("/").pop());
    const existing = PRODUCT_FIXTURES.find((product) => product.id === id);
    if (!existing) {
      return HttpResponse.json({ message: `Product with id '${id}' not found` }, { status: 404 });
    }
    return HttpResponse.json(existing);
  }),
  http.put(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    recordRequest(request, body);
    const id = Number(params.id);
    const existing = PRODUCT_FIXTURES.find((product) => product.id === id);
    if (!existing) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({ ...existing, ...body, id });
  }),
  http.delete(`${API_ORIGIN}/products/:id`, ({ request, params }) => {
    recordRequest(request);
    const id = Number(params.id);
    const existing = PRODUCT_FIXTURES.find((product) => product.id === id);
    if (!existing) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json(existing);
  }),
  http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    recordRequest(request, body);
    return HttpResponse.json(
      {
        id: 195,
        title: body.title,
        price: body.price,
        stock: body.stock,
        description: body.description,
        brand: body.brand,
        category: body.category,
        discountPercentage: body.discountPercentage,
      },
      { status: 201 },
    );
  }),
];
