"use client";

import { useEffect, useRef, useState } from "react";

import { selectFilters } from "@/store/filters-slice";
import { useAppSelector } from "@/store/typed-hooks";
import { selectViewMode } from "@/store/ui-slice";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import { useProductMutations } from "../_hooks/use-product-mutations";
import { useProductsQueryParams } from "../_hooks/use-products-query-params";
import { buildQueryPlan } from "../_lib/query-plan";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { EditProductDialog } from "./EditProductDialog";
import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsPagination } from "./ProductsPagination";
import { ProductsResults } from "./ProductsResults";
import { ProductsToastViewport } from "./ProductsToastViewport";
import { ProductsToolbar } from "./ProductsToolbar";

import type { DirectoryMeta } from "../_lib/results-state";

const INITIAL_META: DirectoryMeta = { planKey: null, total: null, categorySlugs: null };

export function ProductsDirectory() {
  const [meta, setMeta] = useState<DirectoryMeta>(INITIAL_META);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const restoreFocusRef = useRef<HTMLButtonElement | null>(null);
  const { pendingProductIds, toast, updateProduct, deleteProduct } = useProductMutations();
  const filters = useAppSelector(selectFilters);
  const viewMode = useAppSelector(selectViewMode);
  const plan = buildQueryPlan(filters);
  const planKey = JSON.stringify(plan);
  const { ready } = useProductsQueryParams({
    total: meta.planKey === planKey ? meta.total : null,
    categorySlugs: meta.categorySlugs,
  });

  useEffect(
    function restoreActionFocus() {
      if (editTarget !== null || deleteTarget !== null) return;
      const trigger = restoreFocusRef.current;
      if (!trigger) return;
      restoreFocusRef.current = null;

      if (trigger.isConnected) {
        trigger.focus();
        return;
      }

      const nextAction = document.querySelector<HTMLButtonElement>("button[aria-label^='Edit ']");
      if (nextAction) {
        nextAction.focus();
        return;
      }

      document.querySelector<HTMLElement>("h1")?.focus();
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

  function handleSaveEdit(request: UpdateProductRequest) {
    const product = editTarget;
    setEditTarget(null);
    if (product) updateProduct(product, request);
  }

  function handleCloseDelete() {
    setDeleteTarget(null);
  }

  function handleConfirmDelete(product: Product) {
    setDeleteTarget(null);
    deleteProduct(product);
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
            pendingProductIds={pendingProductIds}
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
      <ProductsToastViewport
        toast={toast.active}
        onPause={toast.pause}
        onResume={toast.resume}
      />
    </main>
  );
}
