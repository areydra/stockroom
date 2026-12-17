"use client";

import { useEffect, useRef, useState } from "react";

import {
  clearProductDraft,
  readProductDraft,
  writeProductDraft,
} from "@/lib/product-draft-storage";
import { cloneProductFormValues, EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import type { AppDispatch } from "@/store";
import {
  discardDraft,
  hydrateDraft,
  saveDraft,
  selectDraftTitle,
} from "@/store/product-draft-slice";
import type { ProductDraft } from "@/store/product-draft-slice";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";

import type { UseFormReturn } from "react-hook-form";

export type UseProductDraftInput = {
  methods: UseFormReturn<ProductWizardFormValues>;
  currentStep: ProductWizardStep;
  setCurrentStep: (step: ProductWizardStep) => void;
};

export type UseProductDraftResult = {
  hydrated: boolean;
  isPromptOpen: boolean;
  draftTitle: string;
  resolveResume: () => void;
  resolveDiscard: () => void;
};

const RESUME_FOCUS_SELECTORS: Record<ProductWizardStep, string> = {
  1: "#product-wizard-title",
  2: "#product-wizard-price",
  3: "#product-wizard-weight",
  4: 'button[aria-label="Edit basic information"]',
};

const DISCARD_FOCUS_SELECTOR = "#product-wizard-title";
const FALLBACK_FOCUS_SELECTOR = "h1";

function isEmptyFormValues(values: ProductWizardFormValues): boolean {
  const empty = EMPTY_PRODUCT_FORM_VALUES;
  return (
    values.title === empty.title &&
    values.brand === empty.brand &&
    values.category === empty.category &&
    values.description === empty.description &&
    values.price === empty.price &&
    values.stock === empty.stock &&
    values.discount === empty.discount &&
    values.variations.length === 0 &&
    values.weight === empty.weight &&
    values.width === empty.width &&
    values.height === empty.height &&
    values.depth === empty.depth &&
    values.requiresSpecialHandling === empty.requiresSpecialHandling &&
    values.hazardousMaterialDisclaimer === empty.hazardousMaterialDisclaimer &&
    values.specialShippingNotes === empty.specialShippingNotes
  );
}

function persistDraft(
  values: ProductWizardFormValues,
  currentStep: ProductWizardStep,
  dispatch: AppDispatch,
): void {
  if (currentStep === 1 && isEmptyFormValues(values)) {
    dispatch(discardDraft());
    clearProductDraft();
    return;
  }

  const nextDraft: ProductDraft = {
    schemaVersion: 1,
    values: cloneProductFormValues(values),
    currentStep,
    savedAt: new Date().toISOString(),
  };
  dispatch(saveDraft(nextDraft));
  writeProductDraft(nextDraft);
}

export function useProductDraft({
  methods,
  currentStep,
  setCurrentStep,
}: UseProductDraftInput): UseProductDraftResult {
  const dispatch = useAppDispatch();
  const draftTitle = useAppSelector(selectDraftTitle);
  const [hydrated, setHydrated] = useState(false);
  const [isPromptOpen, setPromptOpen] = useState(false);
  const lastSavedStepRef = useRef<ProductWizardStep>(currentStep);
  const focusTimerRef = useRef<number | null>(null);
  const { getValues, reset, watch } = methods;

  useEffect(
    function hydrateDraftOnce() {
      const storedDraft = readProductDraft();
      if (storedDraft !== null) {
        dispatch(hydrateDraft(storedDraft));
        reset(cloneProductFormValues(storedDraft.values));
        setCurrentStep(storedDraft.currentStep);
        setPromptOpen(true);
      } else {
        dispatch(hydrateDraft(null));
      }
      setHydrated(true);
    },
    [dispatch, reset, setCurrentStep],
  );

  useEffect(function clearFocusTimerOnUnmount() {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  useEffect(
    function saveDraftOnStepChange() {
      if (!hydrated || isPromptOpen) {
        lastSavedStepRef.current = currentStep;
        return;
      }
      if (lastSavedStepRef.current === currentStep) return;
      lastSavedStepRef.current = currentStep;
      persistDraft(getValues(), currentStep, dispatch);
    },
    [currentStep, hydrated, isPromptOpen, getValues, dispatch],
  );

  useEffect(
    function subscribeToValueChanges() {
      if (!hydrated || isPromptOpen) return undefined;
      const subscription = watch(() => {
        persistDraft(getValues(), currentStep, dispatch);
      });
      return () => subscription.unsubscribe();
    },
    [hydrated, isPromptOpen, currentStep, getValues, watch, dispatch],
  );

  function scheduleFocus(selector: string): void {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(function focusPromptTarget() {
      focusTimerRef.current = null;
      const target =
        document.querySelector<HTMLElement>(selector) ??
        document.querySelector<HTMLElement>(FALLBACK_FOCUS_SELECTOR);
      target?.focus();
    }, 0);
  }

  function resolveResume(): void {
    setPromptOpen(false);
    scheduleFocus(RESUME_FOCUS_SELECTORS[currentStep]);
  }

  function resolveDiscard(): void {
    dispatch(discardDraft());
    clearProductDraft();
    reset(cloneProductFormValues(EMPTY_PRODUCT_FORM_VALUES));
    setCurrentStep(1);
    setPromptOpen(false);
    scheduleFocus(DISCARD_FOCUS_SELECTOR);
  }

  return {
    hydrated,
    isPromptOpen,
    draftTitle,
    resolveResume,
    resolveDiscard,
  };
}
