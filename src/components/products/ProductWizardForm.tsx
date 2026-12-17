"use client";

import { useEffect } from "react";

import { FormProvider, type Path, type UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";

import { StepBasicInfo } from "./ProductWizard/StepBasicInfo";
import { StepPricingStock } from "./ProductWizard/StepPricingStock";
import { StepShipping } from "./ProductWizard/StepShipping";
import { ProductWizardReview } from "./ProductWizardReview";

export type ProductWizardFormMode = "create" | "edit";

export type ProductWizardFormProps = {
  methods: UseFormReturn<ProductWizardFormValues>;
  mode: ProductWizardFormMode;
  currentStep: ProductWizardStep;
  categoryLabel: string;
  onStepChange: (step: ProductWizardStep) => void;
  onCancel?: () => void;
  onCategoryChange?: (slug: string) => void;
  onSubmit: (values: ProductWizardFormValues) => void;
  saveDisabled?: boolean;
  savePending?: boolean;
  primingError?: boolean;
  onRetryPriming?: () => void;
};

const STEP_FIELDS: Record<ProductWizardStep, readonly Path<ProductWizardFormValues>[]> = {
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

export function ProductWizardForm({
  methods,
  mode,
  currentStep,
  categoryLabel,
  onStepChange,
  onCancel,
  onCategoryChange,
  onSubmit,
  saveDisabled = false,
  savePending = false,
  primingError = false,
  onRetryPriming,
}: ProductWizardFormProps) {
  const { trigger, getValues, getFieldState, setFocus, watch } = methods;
  const category = watch("category");

  useEffect(
    function reportCategorySlug() {
      if (category !== undefined) onCategoryChange?.(category);
    },
    [category, onCategoryChange],
  );

  function firstInvalidPath(step: ProductWizardStep): Path<ProductWizardFormValues> | null {
    for (const field of STEP_FIELDS[step]) {
      if (getFieldState(field).error) return field;
    }
    if (step === 2) {
      const rows = getValues("variations");
      for (let index = 0; index < rows.length; index += 1) {
        for (const key of VARIATION_KEYS) {
          const path = `variations.${index}.${key}` as Path<ProductWizardFormValues>;
          if (getFieldState(path).error) return path;
        }
      }
    }
    return null;
  }

  function focusFirstInvalid(step: ProductWizardStep) {
    const path = firstInvalidPath(step);
    if (path) setFocus(path);
  }

  async function validateCurrentStep(step: ProductWizardStep): Promise<boolean> {
    const valid = await trigger([...STEP_FIELDS[step]], { shouldFocus: false });
    if (!valid) focusFirstInvalid(step);
    return valid;
  }

  async function handleContinue() {
    if (currentStep === 4) return;
    if (await validateCurrentStep(currentStep)) {
      onStepChange((currentStep + 1) as ProductWizardStep);
    }
  }

  function handleBack() {
    if (currentStep > 1) onStepChange((currentStep - 1) as ProductWizardStep);
  }

  async function handleSave() {
    if (saveDisabled || savePending) return;
    const valid = await trigger(undefined, { shouldFocus: false });
    if (!valid) {
      let invalidStep: ProductWizardStep = 1;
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
    onSubmit(getValues());
  }

  const isCreate = mode === "create";
  const stepFields = (
    <>
      {currentStep === 1 ? <StepBasicInfo /> : null}
      {currentStep === 2 ? <StepPricingStock /> : null}
      {currentStep === 3 ? <StepShipping /> : null}
      {currentStep === 4 ? (
        <ProductWizardReview
          values={watch()}
          categoryLabel={categoryLabel}
          onEditStep={onStepChange}
        />
      ) : null}
    </>
  );

  if (isCreate) {
    return (
      <FormProvider {...methods}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (currentStep === 4) void handleSave();
          }}
          className="mt-4 md:mt-5 lg:mt-4"
        >
          <div className="rounded-16 border border-warm-200 bg-white p-4 md:p-6">{stepFields}</div>
          <div className="mt-4 md:mt-5">
            {currentStep === 4 && primingError ? (
              <div className="mb-3 flex flex-col gap-3 md:mb-4 md:flex-row md:items-center md:justify-between">
                <p className="text-small text-red-500">Couldn't load the directory. Try again.</p>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={onRetryPriming}
                  className="w-full md:w-auto"
                >
                  Retry
                </Button>
              </div>
            ) : null}
            <div className="flex flex-col-reverse gap-4 md:flex-row md:justify-end md:gap-3">
              {currentStep > 1 ? (
                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleBack}
                  className="w-full md:w-[148px]"
                >
                  Back
                </Button>
              ) : null}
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
                  disabled={saveDisabled || savePending}
                  onClick={() => void handleSave()}
                  className="w-full md:w-[148px]"
                >
                  {savePending ? "Saving…" : "Save product"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </FormProvider>
    );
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
          {stepFields}
        </div>

        <div className="sticky bottom-0 z-10 shrink-0 border-t border-warm-200 bg-white px-4 pt-[35px] pb-11 md:border-t-0 md:px-8 md:pt-0 md:pb-14">
          <div
            className={cn(
              isCreate
                ? "flex flex-col-reverse gap-4 md:flex-row md:justify-end md:gap-3"
                : "grid grid-cols-2 gap-4 md:flex md:justify-end md:gap-3",
            )}
          >
            {currentStep === 1 ? (
              isCreate ? null : (
                <Button
                  variant="secondary"
                  type="button"
                  onClick={onCancel}
                  className="w-full md:w-[148px]"
                >
                  Cancel
                </Button>
              )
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
                {isCreate ? "Save product" : "Save changes"}
              </Button>
            )}
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
