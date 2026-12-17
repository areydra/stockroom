"use client";

import { useEffect, useRef, useState } from "react";

import { selectFilters } from "@/store/filters-slice";
import { useAppSelector } from "@/store/typed-hooks";
import { selectViewMode } from "@/store/ui-slice";
import type { Product } from "@/types/product.types";

import { useProductsQueryParams } from "../_hooks/use-products-query-params";
import { buildQueryPlan } from "../_lib/query-plan";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { EditProductDialog } from "./EditProductDialog";
import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsPagination } from "./ProductsPagination";
import { ProductsResults } from "./ProductsResults";
import { ProductsToolbar } from "./ProductsToolbar";

import type { DirectoryMeta } from "../_lib/results-state";

const INITIAL_META: DirectoryMeta = { total: null, categorySlugs: null };

export function ProductsDirectory() {
  const [meta, setMeta] = useState<DirectoryMeta>(INITIAL_META);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const restoreFocusRef = useRef<HTMLButtonElement | null>(null);
  const { ready } = useProductsQueryParams({
    total: meta.total,
    categorySlugs: meta.categorySlugs,
  });
  const filters = useAppSelector(selectFilters);
  const viewMode = useAppSelector(selectViewMode);
  const plan = buildQueryPlan(filters);

  useEffect(
    function restoreActionFocus() {
      if (editTarget !== null || deleteTarget !== null) return;
      const trigger = restoreFocusRef.current;
      if (!trigger) return;
      restoreFocusRef.current = null;
      trigger.focus();
    },
    [editTarget, deleteTarget],
  );

  function handleEditProduct(product: Product, trigger: HTMLButtonElement) {
    restoreFocusRef.current = trigger;
    setEditTarget(product);
  }

  function handleDeleteProduct(product: Product, trigger: HTMLButtonElement) {
    restoreFocusRef.current = trigger;
    setDeleteTarget(product);
  }

  function handleCloseEdit() {
    setEditTarget(null);
  }

  function handleSaveEdit() {
    setEditTarget(null);
  }

  function handleCloseDelete() {
    setDeleteTarget(null);
  }

  function handleConfirmDelete() {
    setDeleteTarget(null);
  }

  return (
    <main className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0">
      <ProductsToolbar />
      <div className="mt-6 md:mt-5 lg:mt-4">
        {ready ? (
          <ProductsResults
            plan={plan}
            filters={filters}
            viewMode={viewMode}
            onMeta={setMeta}
            onEditProduct={handleEditProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        ) : (
          <>
            <ProductsListSkeleton viewMode={viewMode} />
            <ProductsPagination
              page={filters.page}
              total={0}
              disabled
            />
          </>
        )}
      </div>
      {editTarget ? (
        <EditProductDialog
          product={editTarget}
          onClose={handleCloseEdit}
          onSave={handleSaveEdit}
        />
      ) : null}
      {deleteTarget ? (
        <ConfirmDeleteDialog
          product={deleteTarget}
          onClose={handleCloseDelete}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </main>
  );
}
