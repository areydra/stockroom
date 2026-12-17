"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { ProductWizardForm } from "@/components/products/ProductWizardForm";
import { ProductWizardStepper } from "@/components/products/ProductWizardStepper";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useProductCategories } from "@/hooks/use-product-categories";
import { useProductWizardCategory, useProductWizardForm } from "@/hooks/use-product-wizard-form";
import { cn } from "@/lib/cn";
import { getCategoryLabelForValue } from "@/lib/product-category-options";
import { productToFormDefaults, toUpdateProductRequest } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import type { Product, UpdateProductRequest } from "@/types/product.types";

export type EditProductDialogProps = {
  product: Product;
  onClose: () => void;
  onSave: (request: UpdateProductRequest) => void;
};

export function EditProductDialog({ product, onClose, onSave }: EditProductDialogProps) {
  const [step, setStep] = useState<ProductWizardStep>(1);
  const [isDesktop, setIsDesktop] = useState(false);
  const [dialogHeight, setDialogHeight] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const { categories } = useProductCategories();
  const methods = useProductWizardForm({
    mode: "edit",
    defaultValues: productToFormDefaults(product),
  });
  const watchedCategory = useProductWizardCategory(methods);
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const closeFinishedRef = useRef(false);
  const pendingCloseActionRef = useRef<(() => void) | null>(null);

  useEffect(function focusEditHeading() {
    headingRef.current?.focus();
  }, []);

  useEffect(function trackDesktopViewport() {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 768px)");
    function handleChange(event: MediaQueryListEvent) {
      setIsDesktop(event.matches);
    }
    setIsDesktop(media.matches);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  useEffect(
    function measureStepOneHeight() {
      if (!isDesktop || step !== 1) return;
      const contentNode = contentRef.current;
      if (!contentNode || typeof ResizeObserver === "undefined") return;
      function measure() {
        const height = Math.round(contentNode?.getBoundingClientRect().height ?? 0);
        if (height > 0) {
          setDialogHeight((previous) => (previous === height ? previous : height));
        }
      }
      const frame = window.requestAnimationFrame(measure);
      const observer = new ResizeObserver(measure);
      observer.observe(contentNode);
      return () => {
        window.cancelAnimationFrame(frame);
        observer.disconnect();
      };
    },
    [isDesktop, step],
  );

  const finishClose = useCallback(function finishClose() {
    if (closeFinishedRef.current) return;
    closeFinishedRef.current = true;
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    const action = pendingCloseActionRef.current;
    pendingCloseActionRef.current = null;
    action?.();
  }, []);

  const requestClose = useCallback(
    function requestClose(action?: () => void) {
      if (closing || closeFinishedRef.current) return;
      pendingCloseActionRef.current = action ?? onClose;
      const animationsSupported =
        typeof HTMLDialogElement !== "undefined" &&
        typeof HTMLDialogElement.prototype.getAnimations === "function";
      const mediaAvailable =
        typeof window !== "undefined" && typeof window.matchMedia === "function";
      if (
        !animationsSupported ||
        !mediaAvailable ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        finishClose();
        return;
      }
      setClosing(true);
      closeTimeoutRef.current = window.setTimeout(function finishAfterTimeout() {
        finishClose();
      }, 260);
    },
    [closing, finishClose, onClose],
  );

  const handleDialogAnimationEnd = useCallback(
    function handleDialogAnimationEnd() {
      if (closing) finishClose();
    },
    [closing, finishClose],
  );

  useEffect(function clearCloseTimeoutOnUnmount() {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    };
  }, []);

  const categoryLabel = getCategoryLabelForValue(watchedCategory, categories);
  const dialogStyle =
    isDesktop && dialogHeight !== null ? { height: `${dialogHeight}px` } : undefined;

  function handleSaveSubmit(values: ProductWizardFormValues) {
    const request = toUpdateProductRequest(values);
    requestClose(() => onSave(request));
  }

  return (
    <ModalDialog
      open
      onClose={requestClose}
      onAnimationEnd={handleDialogAnimationEnd}
      dialogState={closing ? "closing" : "open"}
      labelledBy={titleId}
      style={dialogStyle}
      className={cn(
        "flex min-h-0 flex-auto flex-col md:inset-auto md:top-1/2 md:left-1/2 md:m-0 md:flex-1 md:-translate-x-1/2 md:-translate-y-1/2",
        closing
          ? "max-md:animate-sheet-out md:animate-dialog-out"
          : "max-md:animate-sheet-in md:animate-dialog-in",
      )}
      contentClassName="flex h-auto min-h-0 flex-auto flex-col overflow-hidden md:h-full"
    >
      <div
        ref={contentRef}
        className={cn("flex min-h-0 flex-auto flex-col", closing && "pointer-events-none")}
      >
        <header className="relative flex items-start justify-between gap-4 border-b border-warm-200 px-4 pt-[26px] pb-[11px] md:px-8 md:pt-7 md:pb-[13px]">
          <div className="min-w-0 flex-1 pr-12">
            <h2
              ref={headingRef}
              id={titleId}
              tabIndex={-1}
              className="text-h3 text-ink-950 focus-visible:outline-none md:text-h2 md:font-semibold"
            >
              Edit product
            </h2>
            <p className="mt-1 text-label font-medium tracking-normal text-ink-400">
              <span className="hidden md:inline">
                {`${product.sku} - ${categoryLabel} - step ${step} of 4`}
              </span>
              <span className="md:hidden">{`${product.sku} - ${categoryLabel}`}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close edit product"
            onClick={() => requestClose(onClose)}
            className="absolute top-4 right-2 flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none md:top-5 md:right-6"
          >
            <Icon
              name="close"
              className="size-5"
            />
          </button>
        </header>

        <div className="mt-4 px-4 md:px-8">
          <ProductWizardStepper
            currentStep={step}
            mode="edit"
          />
        </div>

        <ProductWizardForm
          methods={methods}
          mode="edit"
          currentStep={step}
          categoryLabel={categoryLabel}
          onStepChange={setStep}
          onCancel={() => requestClose(onClose)}
          onSubmit={handleSaveSubmit}
        />
      </div>
    </ModalDialog>
  );
}
