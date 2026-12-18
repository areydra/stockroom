"use client";

import type { Dispatch, SetStateAction } from "react";

import type { ViewMode } from "@/store/ui-slice";
import type { FiltersState, Product } from "@/types/product.types";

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
  onPreviewProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onEditProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onDeleteProduct: (product: Product, trigger: HTMLButtonElement) => void;
  pendingProductIds?: ReadonlySet<number>;
};

export function ProductsResults({
  plan,
  filters,
  viewMode,
  onMeta,
  onPreviewProduct,
  onEditProduct,
  onDeleteProduct,
  pendingProductIds,
}: ProductsResultsProps) {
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
          onPreviewProduct={onPreviewProduct}
          onEditProduct={onEditProduct}
          onDeleteProduct={onDeleteProduct}
          pendingProductIds={pendingProductIds}
        />
      ) : (
        <ProductsTable
          products={visibleProducts}
          categories={categories}
          onPreviewProduct={onPreviewProduct}
          onEditProduct={onEditProduct}
          onDeleteProduct={onDeleteProduct}
          pendingProductIds={pendingProductIds}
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
