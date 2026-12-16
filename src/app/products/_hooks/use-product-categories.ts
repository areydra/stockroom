"use client";

import { useMemo } from "react";

import { useGetCategoriesQuery } from "@/store/api/products-api";
import type { Category } from "@/types/product.types";

export type ProductCategoriesState = {
  categories: readonly Category[] | undefined;
  categorySlugs: readonly string[] | null;
  isFetching: boolean;
  isError: boolean;
  retry: () => void;
};

export function useProductCategories(): ProductCategoriesState {
  const { data, isFetching, isError, refetch } = useGetCategoriesQuery();
  const categories = data;
  const categorySlugs = useMemo(
    () => (categories ? categories.map((category) => category.slug) : null),
    [categories],
  );

  function retryCategories() {
    void refetch();
  }

  return { categories, categorySlugs, isFetching, isError, retry: retryCategories };
}
