"use client";

import { useEffect, useId, useRef } from "react";

import { Icon } from "@/components/Icon";
import { ProductWizardReview } from "@/components/products/ProductWizardReview";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { useProductCategories } from "@/hooks/use-product-categories";
import { cn } from "@/lib/cn";
import { getCategoryLabelForValue } from "@/lib/product-category-options";
import { productToFormDefaults } from "@/lib/product-wizard-defaults";
import type { Product } from "@/types/product.types";

import { useDialogCloseTransition } from "../_hooks/use-dialog-close-transition";

import { ProductPreviewSkeleton } from "./ProductPreviewSkeleton";

export type ProductPreviewDialogProps = {
  product: Product;
  loading?: boolean;
  onClose: () => void;
};

export function ProductPreviewDialog({
  product,
  loading = false,
  onClose,
}: ProductPreviewDialogProps) {
  const { categories } = useProductCategories();
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const categoryLabel = getCategoryLabelForValue(product.category, categories);
  const values = productToFormDefaults(product);
  const { closing, requestClose, handleDialogAnimationEnd } = useDialogCloseTransition(onClose);

  useEffect(function focusPreviewHeading() {
    headingRef.current?.focus();
  }, []);

  return (
    <ModalDialog
      open
      onClose={requestClose}
      onAnimationEnd={handleDialogAnimationEnd}
      dialogState={closing ? "closing" : "open"}
      labelledBy={titleId}
      className={cn(
        closing
          ? "max-md:animate-sheet-out md:animate-dialog-out"
          : "max-md:animate-sheet-in md:animate-dialog-in",
      )}
      contentClassName="flex min-h-0 flex-auto flex-col overflow-hidden"
    >
      <div className={cn("flex min-h-0 flex-auto flex-col", closing && "pointer-events-none")}>
        <header className="relative flex items-start justify-between gap-4 border-b border-warm-200 px-4 pt-[26px] pb-[11px] md:px-8 md:pt-7 md:pb-[13px]">
          <div className="min-w-0 flex-1 pr-12">
            <h2
              ref={headingRef}
              id={titleId}
              tabIndex={-1}
              className="text-h3 text-ink-950 focus-visible:outline-none md:text-h2 md:font-semibold"
            >
              Product preview
            </h2>
            {loading ? (
              <SkeletonText className="mt-1 w-fit text-label font-medium tracking-normal">
                SKU-XXX-0000 - Category
              </SkeletonText>
            ) : (
              <p className="mt-1 truncate text-label font-medium tracking-normal text-ink-400">
                {`${product.sku} - ${categoryLabel}`}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close product preview"
            onClick={() => requestClose(onClose)}
            className="absolute top-4 right-2 flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none md:top-5 md:right-6"
          >
            <Icon
              name="close"
              className="size-5"
            />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-8">
          {loading ? (
            <ProductPreviewSkeleton />
          ) : (
            <ProductWizardReview
              values={values}
              categoryLabel={categoryLabel}
            />
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
