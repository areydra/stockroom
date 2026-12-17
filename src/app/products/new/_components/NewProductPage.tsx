"use client";

import { useEffect, useState } from "react";

import { ProductWizardForm } from "@/components/products/ProductWizardForm";
import { ProductWizardStepper } from "@/components/products/ProductWizardStepper";
import { PAGE_SIZE } from "@/constants/inventory";
import { useProductCategories } from "@/hooks/use-product-categories";
import { useProductWizardCategory, useProductWizardForm } from "@/hooks/use-product-wizard-form";
import { getCategoryLabelForValue } from "@/lib/product-category-options";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardStep } from "@/lib/product-wizard-schema";
import { useLazyGetProductsQuery } from "@/store/api/products-api";

import { useNewProductSubmit } from "../_hooks/use-new-product-submit";
import { useProductDraft } from "../_hooks/use-product-draft";

import { NewProductHeader } from "./NewProductHeader";
import { NewProductPageSkeleton } from "./NewProductPageSkeleton";
import { ResumeDraftDialog } from "./ResumeDraftDialog";

export function NewProductPage() {
  const [currentStep, setCurrentStep] = useState<ProductWizardStep>(1);
  const methods = useProductWizardForm({
    mode: "create",
    defaultValues: EMPTY_PRODUCT_FORM_VALUES,
  });
  const { hydrated, isPromptOpen, draftTitle, resolveResume, resolveDiscard } = useProductDraft({
    methods,
    currentStep,
    setCurrentStep,
  });
  const { categories } = useProductCategories();
  const watchedCategory = useProductWizardCategory(methods);
  const categoryLabel = getCategoryLabelForValue(watchedCategory, categories);
  const [triggerPriming, primingResult] = useLazyGetProductsQuery();
  const { isReadyToSave, isSubmitting, handleSubmit } = useNewProductSubmit({
    methods,
    primingSucceeded: primingResult.isSuccess,
  });

  useEffect(
    function primeDirectoryPageOnMount() {
      void triggerPriming({ limit: PAGE_SIZE, skip: 0 }, true).catch(() => undefined);
    },
    [triggerPriming],
  );

  function retryPriming(): void {
    void triggerPriming({ limit: PAGE_SIZE, skip: 0 }, true).catch(() => undefined);
  }

  return (
    <>
      <NewProductHeader />
      <main
        aria-busy={hydrated ? undefined : true}
        className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0"
      >
        {hydrated ? (
          <>
            <div className="mt-3.5 md:mt-4 lg:mt-6">
              <ProductWizardStepper
                currentStep={currentStep}
                mode="create"
              />
            </div>
            <ProductWizardForm
              methods={methods}
              mode="create"
              currentStep={currentStep}
              categoryLabel={categoryLabel}
              onStepChange={setCurrentStep}
              onSubmit={handleSubmit}
              saveDisabled={!isReadyToSave || isSubmitting}
              savePending={isSubmitting}
              primingError={primingResult.isError}
              onRetryPriming={retryPriming}
            />
          </>
        ) : (
          <NewProductPageSkeleton />
        )}
      </main>
      {isPromptOpen ? (
        <ResumeDraftDialog
          draftTitle={draftTitle}
          onResume={resolveResume}
          onDiscard={resolveDiscard}
        />
      ) : null}
    </>
  );
}
