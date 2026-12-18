import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import { API_BASE_URL } from "@/constants/inventory";
import type {
  AvailabilityStatus,
  Category,
  CreateProductRequest,
  CreateProductResponse,
  DeleteProductResponse,
  GetProductsArgs,
  GetProductsByCategoryArgs,
  Product,
  ProductPageResponse,
  RawProduct,
  SearchProductsArgs,
  UpdateProductRequest,
} from "@/types/product.types";

import { drawMutationFailure, normalizeApiError } from "./simulated-failure";

import type { ApiError } from "./simulated-failure";
import type { BaseQueryFn, FetchArgs } from "@reduxjs/toolkit/query/react";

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

export type UpdateProductArgs = {
  id: number;
  changes: UpdateProductRequest;
};

export type DeleteProductArgs = {
  id: number;
};

export type RawDeletedProduct = {
  id?: unknown;
  title?: unknown;
  [key: string]: unknown;
};

export type RawUpdatedProduct = {
  id?: unknown;
  title?: unknown;
  price?: unknown;
  [key: string]: unknown;
};

export type UpdateProductResponse = {
  id: number;
  title: string;
  price: number;
};

/** Raw DummyJSON echo shape for POST /products/add; reference only, the app ignores the body. */
export type RawAddedProduct = {
  id?: number;
  title?: string;
  price?: number;
  stock?: number;
  description?: string;
  brand?: string;
  category?: string;
  discountPercentage?: number;
  [key: string]: unknown;
};

export type CreateProductArgs = {
  request: CreateProductRequest;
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

export function toDeleteProductResponse(raw: RawDeletedProduct, id: number): DeleteProductResponse {
  return {
    id: typeof raw.id === "number" ? raw.id : id,
    title: typeof raw.title === "string" ? raw.title : "",
  };
}

export function toUpdateProductResponse(
  raw: RawUpdatedProduct,
  id: number,
  changes: UpdateProductRequest,
): UpdateProductResponse {
  return {
    id: typeof raw.id === "number" ? raw.id : id,
    title: typeof raw.title === "string" && raw.title.length > 0 ? raw.title : changes.title,
    price: typeof raw.price === "number" && Number.isFinite(raw.price) ? raw.price : changes.price,
  };
}

const rawBaseQuery = fetchBaseQuery({ baseUrl: API_BASE_URL });

const appBaseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error) return { error: normalizeApiError(result.error) };
  return result;
};

export const productsApi = createApi({
  reducerPath: "api",
  baseQuery: appBaseQuery,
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
    getProduct: builder.query<Product, number>({
      query: (id) => `/products/${id}`,
      transformResponse: (response) => toProduct(response as RawProduct),
    }),
    updateProduct: builder.mutation<UpdateProductResponse, UpdateProductArgs>({
      queryFn: async ({ id, changes }, _api, _extra, baseQuery) => {
        if (drawMutationFailure()) {
          return { error: { kind: "simulated" } satisfies ApiError };
        }

        const result = await baseQuery({
          url: `/products/${id}`,
          method: "PUT",
          body: changes,
        });

        if (result.error) return { error: result.error };

        return { data: toUpdateProductResponse(result.data as RawUpdatedProduct, id, changes) };
      },
    }),
    deleteProduct: builder.mutation<DeleteProductResponse, DeleteProductArgs>({
      queryFn: async ({ id }, _api, _extra, baseQuery) => {
        if (drawMutationFailure()) {
          return { error: { kind: "simulated" } satisfies ApiError };
        }

        const result = await baseQuery({
          url: `/products/${id}`,
          method: "DELETE",
        });

        if (result.error) return { error: result.error };

        return { data: toDeleteProductResponse(result.data as RawDeletedProduct, id) };
      },
    }),
    createProduct: builder.mutation<CreateProductResponse, CreateProductArgs>({
      queryFn: async ({ request }, _api, _extra, baseQuery) => {
        if (drawMutationFailure()) {
          return { error: { kind: "simulated" } satisfies ApiError };
        }

        const result = await baseQuery({
          url: "/products/add",
          method: "POST",
          body: request,
          responseHandler: (response) => response.text(),
        });

        if (result.error) return { error: result.error };

        return { data: { ok: true } };
      },
    }),
  }),
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useSearchProductsQuery,
  useGetProductsByCategoryQuery,
  useGetCategoriesQuery,
  useGetProductQuery,
  useLazyGetProductQuery,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useCreateProductMutation,
} = productsApi;

export const productsApiReducer = productsApi.reducer;
