"use client";

import { useEffect } from "react";

import { yupResolver } from "@hookform/resolvers/yup";
import { FormProvider, useForm, type Path, type Resolver } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import { toUpdateProductRequest, productToFormDefaults } from "../_lib/edit-product-defaults";
import {
  editProductSchema,
  type EditProductFormValues,
  type EditStep,
} from "../_lib/edit-product-schema";

import { StepBasicInfo } from "./EditProduct/StepBasicInfo";
import { StepPricingStock } from "./EditProduct/StepPricingStock";
import { StepShipping } from "./EditProduct/StepShipping";
import { EditProductReview } from "./EditProductReview";

export type EditProductFormProps = {
  product: Product;
  currentStep: EditStep;
  categoryLabel: string;
  onStepChange: (step: EditStep) => void;
  onCategoryChange: (slug: string) => void;
  onCancel: () => void;
  onSubmit: (request: UpdateProductRequest) => void;
};

const STEP_FIELDS: Record<EditStep, readonly Path<EditProductFormValues>[]> = {
  1: ["title", "brand", "category", "description"],
  2: ["price", "stock", "discount", "variations"],
  3: [
    "weight",
    "width",
    "height",
    "depth",
    "requiresSpecialHandling",
    "hazardousMaterialDisclaimer",
    "specialShippingNotes",
  ],
  4: [],
};

const VARIATION_KEYS = ["color", "size", "sku", "extraPrice"] as const;

export function EditProductForm({
  product,
  currentStep,
  categoryLabel,
  onStepChange,
  onCategoryChange,
  onCancel,
  onSubmit,
}: EditProductFormProps) {
  const methods = useForm<EditProductFormValues>({
    defaultValues: productToFormDefaults(product),
    resolver: yupResolver(editProductSchema) as unknown as Resolver<EditProductFormValues>,
    mode: "onSubmit",
    shouldFocusError: false,
  });
  const { trigger, getValues, getFieldState, setFocus, watch } = methods;
  const category = watch("category");

  useEffect(
    function reportCategorySlug() {
      onCategoryChange(category);
    },
    [category, onCategoryChange],
  );

  function firstInvalidPath(step: EditStep): Path<EditProductFormValues> | null {
    for (const field of STEP_FIELDS[step]) {
      if (getFieldState(field).error) return field;
    }
    if (step === 2) {
      const rows = getValues("variations");
      for (let index = 0; index < rows.length; index += 1) {
        for (const key of VARIATION_KEYS) {
          const path = `variations.${index}.${key}` as Path<EditProductFormValues>;
          if (getFieldState(path).error) return path;
        }
      }
    }
    return null;
  }

  function focusFirstInvalid(step: EditStep) {
    const path = firstInvalidPath(step);
    if (path) setFocus(path);
  }

  async function validateCurrentStep(step: EditStep): Promise<boolean> {
    const valid = await trigger([...STEP_FIELDS[step]], { shouldFocus: false });
    if (!valid) focusFirstInvalid(step);
    return valid;
  }

  async function handleContinue() {
    if (currentStep === 4) return;
    if (await validateCurrentStep(currentStep)) {
      onStepChange((currentStep + 1) as EditStep);
    }
  }

  function handleBack() {
    if (currentStep > 1) onStepChange((currentStep - 1) as EditStep);
  }

  async function handleSave() {
    const valid = await trigger(undefined, { shouldFocus: false });
    if (!valid) {
      let invalidStep: EditStep = 1;
      for (const step of [1, 2, 3] as const) {
        if (firstInvalidPath(step)) {
          invalidStep = step;
          break;
        }
      }
      if (invalidStep === currentStep) {
        focusFirstInvalid(invalidStep);
      } else {
        onStepChange(invalidStep);
        window.setTimeout(function focusAfterStepJump() {
          focusFirstInvalid(invalidStep);
        }, 0);
      }
      return;
    }
    onSubmit(toUpdateProductRequest(getValues()));
  }

  return (
    <FormProvider {...methods}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (currentStep === 4) void handleSave();
        }}
        className="mt-4 flex min-h-0 flex-auto flex-col md:flex-1"
      >
        <div
          data-edit-scroll
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 md:px-8"
        >
          {currentStep === 1 ? <StepBasicInfo /> : null}
          {currentStep === 2 ? <StepPricingStock /> : null}
          {currentStep === 3 ? <StepShipping /> : null}
          {currentStep === 4 ? (
            <EditProductReview
              values={watch()}
              categoryLabel={categoryLabel}
              onEditStep={onStepChange}
            />
          ) : null}
        </div>

        <div className="sticky bottom-0 z-10 shrink-0 border-t border-warm-200 bg-white px-4 pt-[35px] pb-11 md:border-t-0 md:px-8 md:pt-0 md:pb-14">
          <div className="grid grid-cols-2 gap-4 md:flex md:justify-end md:gap-3">
            {currentStep === 1 ? (
              <Button
                variant="secondary"
                type="button"
                onClick={onCancel}
                className="w-full md:w-[148px]"
              >
                Cancel
              </Button>
            ) : (
              <Button
                variant="secondary"
                type="button"
                onClick={handleBack}
                className="w-full md:w-[148px]"
              >
                Back
              </Button>
            )}
            {currentStep < 4 ? (
              <Button
                type="button"
                onClick={() => void handleContinue()}
                className="w-full md:w-[148px]"
              >
                {currentStep === 3 ? "Review" : "Continue"}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => void handleSave()}
                className="w-full md:w-[148px]"
              >
                Save changes
              </Button>
            )}
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
