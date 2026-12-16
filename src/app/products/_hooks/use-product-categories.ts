"use client";

import { useMemo } from "react";

import { useGetCategoriesQuery } from "@/store/api/products-api";
import type { Category } from "@/types/product.types";

export type ProductCategoriesState = {
  categories: readonly Category[] | undefined;
  categorySlugs: readonly string[] | null;
};

export function useProductCategories(): ProductCategoriesState {
  const { data } = useGetCategoriesQuery();
  const categories = data;
  const categorySlugs = useMemo(
    () => (categories ? categories.map((category) => category.slug) : null),
    [categories],
  );

  return { categories, categorySlugs };
}
