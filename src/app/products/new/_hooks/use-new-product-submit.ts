"use client";

import { useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { writeProductDraft } from "@/lib/product-draft-storage";
import { cloneProductFormValues, toProductRequest } from "@/lib/product-wizard-defaults";
import { productWizardSchema } from "@/lib/product-wizard-schema";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { allocateSessionIdentity, buildCreatedProduct } from "@/lib/session-product";
import { queueCreate, saveDraft, selectPendingCreate } from "@/store/product-draft-slice";
import type { ProductDraft } from "@/store/product-draft-slice";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";
import type { CreateProductRequest } from "@/types/product.types";

import type { UseFormReturn } from "react-hook-form";

export type UseNewProductSubmitInput = {
  methods: UseFormReturn<ProductWizardFormValues>;
  primingSucceeded: boolean;
};

export type UseNewProductSubmitResult = {
  isReadyToSave: boolean;
  isSubmitting: boolean;
  handleSubmit: (values: ProductWizardFormValues) => void;
};

export function useNewProductSubmit({
  primingSucceeded,
}: UseNewProductSubmitInput): UseNewProductSubmitResult {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pendingCreate = useAppSelector(selectPendingCreate);
  const [handoffPending, setHandoffPending] = useState(false);
  const submittingRef = useRef(false);
  const isSubmitting = handoffPending || pendingCreate !== null;
  const isReadyToSave = primingSucceeded && pendingCreate === null && !handoffPending;

  function handleSubmit(values: ProductWizardFormValues): void {
    if (!isReadyToSave || pendingCreate !== null || handoffPending || submittingRef.current) return;
    if (!productWizardSchema.isValidSync(values)) return;
    submittingRef.current = true;

    const draft: ProductDraft = {
      schemaVersion: 1,
      values: cloneProductFormValues(values),
      currentStep: 4,
      savedAt: new Date().toISOString(),
    };
    dispatch(saveDraft(draft));
    writeProductDraft(draft);

    const request: CreateProductRequest = toProductRequest(values);
    const identity = allocateSessionIdentity(values);
    const product = buildCreatedProduct(values, identity);

    setHandoffPending(true);
    dispatch(queueCreate({ product, request, queuedAt: Date.now() }));
    router.push("/products?page=1", { scroll: false });
  }

  return { isReadyToSave, isSubmitting, handleSubmit };
}
