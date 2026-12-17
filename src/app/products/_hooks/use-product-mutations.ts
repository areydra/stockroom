"use client";

import { useRef, useState } from "react";

import { formatPrice } from "@/lib/format-price";
import type { AppStore } from "@/store";
import { patchProductDelete, patchProductUpdate } from "@/store/api/cache-patch";
import { useDeleteProductMutation, useUpdateProductMutation } from "@/store/api/products-api";
import type {
  DeleteProductArgs,
  UpdateProductArgs,
  UpdateProductResponse,
} from "@/store/api/products-api";
import { useAppStore } from "@/store/typed-hooks";
import type { DeleteProductResponse, Product, UpdateProductRequest } from "@/types/product.types";

import { buildOptimisticProduct } from "../_lib/optimistic-product";

import { useToastQueue } from "./use-toast-queue";

import type { ToastQueue } from "./use-toast-queue";

type MutationRuntime = {
  store: AppStore;
  toast: ToastQueue;
  updateProductRequest: (args: UpdateProductArgs) => Promise<UpdateProductResponse>;
  deleteProductRequest: (args: DeleteProductArgs) => Promise<DeleteProductResponse>;
  markPending: (productId: number) => boolean;
  clearPending: (productId: number) => void;
};

async function runUpdateAttempt(
  runtime: MutationRuntime,
  product: Product,
  request: UpdateProductRequest,
  fromRetry: boolean,
): Promise<void> {
  if (!runtime.markPending(product.id)) return;

  const optimistic = buildOptimisticProduct(product, request);
  const patch = patchProductUpdate(runtime.store, optimistic);

  try {
    await runtime.updateProductRequest({ id: product.id, changes: request });
    runtime.clearPending(product.id);
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "success",
      title: "Product updated",
      body: `${request.title} - ${formatPrice(request.price)}`,
    });
  } catch {
    patch.undo();
    runtime.clearPending(product.id);
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "error",
      title: "Couldn't update product",
      body: "Rolled back to the previous values.",
      actionLabel: "Retry",
      onAction: function retryUpdate() {
        runtime.toast.setActionDisabled(true);
        void runUpdateAttempt(runtime, product, request, true);
      },
    });
  }
}

async function runDeleteAttempt(
  runtime: MutationRuntime,
  product: Product,
  fromRetry: boolean,
): Promise<void> {
  if (!runtime.markPending(product.id)) return;

  const patch = patchProductDelete(runtime.store, product.id);

  try {
    await runtime.deleteProductRequest({ id: product.id });
    runtime.clearPending(product.id);
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "success",
      title: "Product deleted",
      body: `${product.title} removed from the directory.`,
    });
  } catch {
    patch.undo();
    runtime.clearPending(product.id);
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "error",
      title: "Couldn't delete product",
      body: "Rolled back to the previous list.",
      actionLabel: "Retry",
      onAction: function retryDelete() {
        runtime.toast.setActionDisabled(true);
        void runDeleteAttempt(runtime, product, true);
      },
    });
  }
}

export type ProductMutations = {
  pendingProductIds: ReadonlySet<number>;
  toast: ToastQueue;
  updateProduct: (product: Product, request: UpdateProductRequest) => void;
  deleteProduct: (product: Product) => void;
};

export function useProductMutations(): ProductMutations {
  const store = useAppStore();
  const toast = useToastQueue();
  const [updateProductMutation] = useUpdateProductMutation();
  const [deleteProductMutation] = useDeleteProductMutation();
  const [pendingProductIds, setPendingProductIds] = useState<ReadonlySet<number>>(new Set());
  const pendingRef = useRef<Set<number>>(new Set());

  const runtime: MutationRuntime = {
    store,
    toast,
    updateProductRequest: (args) => updateProductMutation(args).unwrap(),
    deleteProductRequest: (args) => deleteProductMutation(args).unwrap(),
    markPending(productId) {
      if (pendingRef.current.has(productId)) return false;
      pendingRef.current.add(productId);
      setPendingProductIds(new Set(pendingRef.current));
      return true;
    },
    clearPending(productId) {
      pendingRef.current.delete(productId);
      setPendingProductIds(new Set(pendingRef.current));
    },
  };

  function updateProduct(product: Product, request: UpdateProductRequest) {
    void runUpdateAttempt(runtime, product, request, false);
  }

  function deleteProduct(product: Product) {
    void runDeleteAttempt(runtime, product, false);
  }

  return { pendingProductIds, toast, updateProduct, deleteProduct };
}
