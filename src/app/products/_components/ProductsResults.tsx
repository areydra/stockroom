"use client";

import type { Dispatch, SetStateAction } from "react";

import type { ViewMode } from "@/store/ui-slice";
import type { FiltersState } from "@/types/product.types";

import { useProductsResultsModel } from "../_hooks/use-products-results-model";

import { ProductsCardGrid } from "./ProductsCardGrid";
import { ProductsEmptyState } from "./ProductsEmptyState";
import { ProductsErrorState } from "./ProductsErrorState";
import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsPagination } from "./ProductsPagination";
import { ProductsTable } from "./ProductsTable";

import type { QueryPlan } from "../_lib/query-plan";
import type { DirectoryMeta } from "../_lib/results-state";

export type ProductsResultsProps = {
  plan: QueryPlan;
  filters: FiltersState;
  viewMode: ViewMode;
  onMeta: Dispatch<SetStateAction<DirectoryMeta>>;
};

export function ProductsResults({ plan, filters, viewMode, onMeta }: ProductsResultsProps) {
  const { state, visibleProducts, categories, pagination, retry } = useProductsResultsModel({
    plan,
    filters,
    onMeta,
  });

  return (
    <div>
      {state === "loading" || state === "clamped" ? (
        <ProductsListSkeleton viewMode={viewMode} />
      ) : state === "error" ? (
        <ProductsErrorState onRetry={retry} />
      ) : state === "empty" ? (
        <ProductsEmptyState />
      ) : viewMode === "cards" ? (
        <ProductsCardGrid
          products={visibleProducts}
          categories={categories}
        />
      ) : (
        <ProductsTable
          products={visibleProducts}
          categories={categories}
        />
      )}
      <ProductsPagination
        page={pagination.page}
        total={pagination.total}
        disabled={pagination.disabled}
      />
    </div>
  );
}
