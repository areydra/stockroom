"use client";

import { skipToken } from "@reduxjs/toolkit/query";

import {
  useGetProductsByCategoryQuery,
  useGetProductsQuery,
  useSearchProductsQuery,
} from "@/store/api/products-api";
import type { ProductPageResponse } from "@/types/product.types";

import type { QueryPlan } from "../_lib/query-plan";

export type ActiveProductsQuery = {
  data: ProductPageResponse | undefined;
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
  refetch: () => unknown;
};

export function useActiveProductsQuery(plan: QueryPlan): ActiveProductsQuery {
  const productsQuery = useGetProductsQuery(
    plan.endpoint === "getProducts" ? plan.args : skipToken,
  );
  const searchQuery = useSearchProductsQuery(
    plan.endpoint === "searchProducts" ? plan.args : skipToken,
  );
  const categoryQuery = useGetProductsByCategoryQuery(
    plan.endpoint === "getProductsByCategory" ? plan.args : skipToken,
  );

  if (plan.endpoint === "getProducts") {
    return {
      data: productsQuery.data,
      isFetching: productsQuery.isFetching,
      isError: productsQuery.isError,
      isSuccess: productsQuery.isSuccess,
      refetch: () => productsQuery.refetch(),
    };
  }

  if (plan.endpoint === "searchProducts") {
    return {
      data: searchQuery.data,
      isFetching: searchQuery.isFetching,
      isError: searchQuery.isError,
      isSuccess: searchQuery.isSuccess,
      refetch: () => searchQuery.refetch(),
    };
  }

  return {
    data: categoryQuery.data,
    isFetching: categoryQuery.isFetching,
    isError: categoryQuery.isError,
    isSuccess: categoryQuery.isSuccess,
    refetch: () => categoryQuery.refetch(),
  };
}
