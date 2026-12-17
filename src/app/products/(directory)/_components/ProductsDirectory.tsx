"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { usePathname } from "next/navigation";

import { PENDING_CREATE_MAX_AGE_MS } from "@/constants/inventory";
import { patchProductCreate } from "@/store/api/cache-patch";
import { selectFilters } from "@/store/filters-slice";
import { clearPendingCreate, selectPendingCreate } from "@/store/product-draft-slice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/store/typed-hooks";
import { selectViewMode } from "@/store/ui-slice";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import { useProductMutations } from "../_hooks/use-product-mutations";
import { useProductsQueryParams } from "../_hooks/use-products-query-params";
import { buildQueryPlan } from "../_lib/query-plan";
import { INITIAL_DIRECTORY_META } from "../_lib/results-state";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { EditProductDialog } from "./EditProductDialog";
import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsPagination } from "./ProductsPagination";
import { ProductsResults } from "./ProductsResults";
import { ProductsToastViewport } from "./ProductsToastViewport";
import { ProductsToolbar } from "./ProductsToolbar";

import type { CreateProductAttempt } from "../_hooks/use-product-mutations";
import type { DirectoryMeta } from "../_lib/results-state";

export function ProductsDirectory() {
  const [meta, setMeta] = useState<DirectoryMeta>(INITIAL_DIRECTORY_META);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [createAttempts, setCreateAttempts] = useState<CreateProductAttempt[]>([]);
  const restoreFocusRef = useRef<HTMLButtonElement | null>(null);
  const consumedCreateIdsRef = useRef<Set<number>>(new Set());
  const startedCreateIdsRef = useRef<Set<number>>(new Set());
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const pendingCreate = useAppSelector(selectPendingCreate);
  const { pendingProductIds, toast, updateProduct, deleteProduct, createProduct } =
    useProductMutations();
  const filters = useAppSelector(selectFilters);
  const viewMode = useAppSelector(selectViewMode);
  const plan = buildQueryPlan(filters);
  const planKey = JSON.stringify(plan);
  const { ready } = useProductsQueryParams({
    total: meta.planKey === planKey ? meta.total : null,
    categorySlugs: meta.categorySlugs,
  });

  useLayoutEffect(
    function applyPendingCreateOptimistically() {
      if (pendingCreate === null) return;

      const isExpired = Date.now() - pendingCreate.queuedAt > PENDING_CREATE_MAX_AGE_MS;
      if (pathname !== "/products" || isExpired) {
        dispatch(clearPendingCreate());
        return;
      }

      const { product, request } = pendingCreate;
      if (consumedCreateIdsRef.current.has(product.id)) {
        dispatch(clearPendingCreate());
        return;
      }

      consumedCreateIdsRef.current.add(product.id);
      const patch = patchProductCreate(store, product);
      setCreateAttempts((previous) => [...previous, { product, request, patch }]);
      dispatch(clearPendingCreate());
    },
    [pendingCreate, pathname, dispatch, store],
  );

  useEffect(
    function startPendingCreateAttempts() {
      for (const attempt of createAttempts) {
        if (startedCreateIdsRef.current.has(attempt.product.id)) continue;
        startedCreateIdsRef.current.add(attempt.product.id);
        createProduct(attempt);
      }
    },
    [createAttempts, createProduct],
  );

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
