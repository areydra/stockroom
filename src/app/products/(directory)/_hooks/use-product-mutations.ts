"use client";

import { useRef, useState } from "react";

import { formatPrice } from "@/lib/format-price";
import { buildOptimisticProduct } from "@/lib/optimistic-product";
import { clearProductDraft } from "@/lib/product-draft-storage";
import type { AppStore } from "@/store";
import {
  patchProductCreate,
  patchProductDelete,
  patchProductUpdate,
} from "@/store/api/cache-patch";
import type { CachePatch } from "@/store/api/cache-patch";
import {
  useCreateProductMutation,
  useDeleteProductMutation,
  useUpdateProductMutation,
} from "@/store/api/products-api";
import type {
  CreateProductArgs,
  DeleteProductArgs,
  UpdateProductArgs,
  UpdateProductResponse,
} from "@/store/api/products-api";
import { simulateSessionMutation } from "@/store/api/simulated-failure";
import { completeCreate } from "@/store/product-draft-slice";
import { recordSessionEdit } from "@/store/session-edits-slice";
import { useAppStore } from "@/store/typed-hooks";
import type {
  CreateProductRequest,
  CreateProductResponse,
  DeleteProductResponse,
  Product,
  UpdateProductRequest,
} from "@/types/product.types";

import { useToastQueue } from "./use-toast-queue";

import type { ToastQueue } from "./use-toast-queue";

type MutationRuntime = {
  store: AppStore;
  toast: ToastQueue;
  updateProductRequest: (args: UpdateProductArgs) => Promise<UpdateProductResponse>;
  deleteProductRequest: (args: DeleteProductArgs) => Promise<DeleteProductResponse>;
  createProductRequest: (args: CreateProductArgs) => Promise<CreateProductResponse>;
  markPending: (productId: number) => boolean;
  clearPending: (productId: number) => void;
};

export type CreateProductAttempt = {
  product: Product;
  request: CreateProductRequest;
  patch: CachePatch;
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
    await (product.isSessionLocal
      ? simulateSessionMutation<UpdateProductResponse>({
          id: product.id,
          title: request.title,
          price: request.price,
        })
      : runtime.updateProductRequest({ id: product.id, changes: request }));
    runtime.clearPending(product.id);
    if (!product.isSessionLocal) {
      runtime.store.dispatch(recordSessionEdit(optimistic));
    }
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
    await (product.isSessionLocal
      ? simulateSessionMutation<DeleteProductResponse>({
          id: product.id,
          title: product.title,
        })
      : runtime.deleteProductRequest({ id: product.id }));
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

async function runCreateAttempt(
  runtime: MutationRuntime,
  attempt: CreateProductAttempt,
  fromRetry: boolean,
): Promise<void> {
  if (!runtime.markPending(attempt.product.id)) return;

  const patch = fromRetry ? patchProductCreate(runtime.store, attempt.product) : attempt.patch;

  try {
    await runtime.createProductRequest({ request: attempt.request });
    runtime.clearPending(attempt.product.id);
    runtime.store.dispatch(completeCreate());
    clearProductDraft();
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "success",
      title: "Product created",
      body: `${attempt.product.title} added to the directory.`,
    });
  } catch {
    patch.undo();
    runtime.clearPending(attempt.product.id);
    if (fromRetry) runtime.toast.dismiss();
    runtime.toast.enqueue({
      tone: "error",
      title: "Couldn't create product",
      body: "Your draft is still saved in this tab. Try again.",
      actionLabel: "Retry",
      onAction: function retryCreate() {
        runtime.toast.setActionDisabled(true);
        void runCreateAttempt(runtime, attempt, true);
      },
    });
  }
}

export type ProductMutations = {
  pendingProductIds: ReadonlySet<number>;
  toast: ToastQueue;
  updateProduct: (product: Product, request: UpdateProductRequest) => void;
  deleteProduct: (product: Product) => void;
  createProduct: (attempt: CreateProductAttempt) => void;
};

export function useProductMutations(): ProductMutations {
  const store = useAppStore();
  const toast = useToastQueue();
  const [updateProductMutation] = useUpdateProductMutation();
  const [deleteProductMutation] = useDeleteProductMutation();
  const [createProductMutation] = useCreateProductMutation();
  const [pendingProductIds, setPendingProductIds] = useState<ReadonlySet<number>>(new Set());
  const pendingRef = useRef<Set<number>>(new Set());

  const runtime: MutationRuntime = {
    store,
    toast,
    updateProductRequest: (args) => updateProductMutation(args).unwrap(),
    deleteProductRequest: (args) => deleteProductMutation(args).unwrap(),
    createProductRequest: (args) => createProductMutation(args).unwrap(),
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

  function createProduct(attempt: CreateProductAttempt) {
    void runCreateAttempt(runtime, attempt, false);
  }

  return { pendingProductIds, toast, updateProduct, deleteProduct, createProduct };
}
