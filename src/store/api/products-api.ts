import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import { API_BASE_URL } from "@/constants/inventory";
import type {
  AvailabilityStatus,
  Category,
  GetProductsArgs,
  GetProductsByCategoryArgs,
  Product,
  ProductPageResponse,
  RawProduct,
  SearchProductsArgs,
} from "@/types/product.types";

export type RawProductPage = {
  products: RawProduct[];
  total: number;
  skip: number;
  limit: number;
};

export type RawCategory = {
  slug: string;
  name: string;
  url: string;
  [key: string]: unknown;
};

const AVAILABILITY_STATUSES: readonly string[] = ["In Stock", "Low Stock", "Out of Stock"];

function toAvailability(value: unknown): AvailabilityStatus | null {
  if (typeof value === "string" && AVAILABILITY_STATUSES.includes(value)) {
    return value as AvailabilityStatus;
  }
  return null;
}

export function toProduct(raw: RawProduct): Product {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    category: raw.category,
    price: raw.price,
    discountPercentage: raw.discountPercentage,
    rating: raw.rating,
    stock: raw.stock,
    brand: raw.brand ?? "",
    sku: raw.sku,
    weight: raw.weight,
    dimensions: {
      width: raw.dimensions.width,
      height: raw.dimensions.height,
      depth: raw.dimensions.depth,
    },
    availabilityStatus: toAvailability(raw.availabilityStatus),
    thumbnail: raw.thumbnail ?? "",
    variations: [],
    requiresSpecialHandling: false,
  };
}

export function toProductPage(raw: RawProductPage): ProductPageResponse {
  return {
    products: raw.products.map(toProduct),
    total: raw.total,
    skip: raw.skip,
    limit: raw.limit,
  };
}

export function toCategories(raw: readonly RawCategory[]): Category[] {
  return raw.map((category) => ({
    slug: category.slug,
    name: category.name,
    url: category.url,
  }));
}

export const productsApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  refetchOnFocus: false,
  refetchOnReconnect: false,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 86400,
  endpoints: (builder) => ({
    getProducts: builder.query<ProductPageResponse, GetProductsArgs>({
      query: (args) => ({
        url: "/products",
        params: {
          limit: args.limit,
          ...(args.skip === undefined ? {} : { skip: args.skip }),
          ...(args.sortBy === undefined ? {} : { sortBy: args.sortBy }),
          ...(args.order === undefined ? {} : { order: args.order }),
        },
      }),
      transformResponse: (response) => toProductPage(response as RawProductPage),
    }),
    searchProducts: builder.query<ProductPageResponse, SearchProductsArgs>({
      query: (args) => ({
        url: "/products/search",
        params: {
          q: args.q,
          limit: args.limit,
          ...(args.skip === undefined ? {} : { skip: args.skip }),
        },
      }),
      transformResponse: (response) => toProductPage(response as RawProductPage),
    }),
    getProductsByCategory: builder.query<ProductPageResponse, GetProductsByCategoryArgs>({
      query: (args) => ({
        url: `/products/category/${encodeURIComponent(args.slug)}`,
        params: {
          limit: args.limit,
          ...(args.skip === undefined ? {} : { skip: args.skip }),
        },
      }),
      transformResponse: (response) => toProductPage(response as RawProductPage),
    }),
    getCategories: builder.query<Category[], void>({
      query: () => "/products/categories",
      transformResponse: (response) => toCategories(response as RawCategory[]),
    }),
  }),
});

export const {
  useGetProductsQuery,
  useSearchProductsQuery,
  useGetProductsByCategoryQuery,
  useGetCategoriesQuery,
} = productsApi;

export const productsApiReducer = productsApi.reducer;
