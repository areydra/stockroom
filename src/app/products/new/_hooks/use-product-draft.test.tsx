import { useState, type ReactNode } from "react";

import { act, renderHook, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft, writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import { makeStore } from "@/store";
import type { ProductDraft } from "@/store/product-draft-slice";

import { useProductDraft } from "./use-product-draft";

type HarnessOptions = {
  initialStep?: ProductWizardStep;
  defaultValues?: ProductWizardFormValues;
};

function renderDraftHook(options: HarnessOptions = {}) {
  const store = makeStore();

  function wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  }

  const result = renderHook(
    () => {
      const methods = useForm<ProductWizardFormValues>({
        defaultValues: options.defaultValues ?? EMPTY_PRODUCT_FORM_VALUES,
      });
      const [currentStep, setCurrentStep] = useState<ProductWizardStep>(options.initialStep ?? 1);
      const draft = useProductDraft({ methods, currentStep, setCurrentStep });
      return { methods, currentStep, setCurrentStep, draft };
    },
    { wrapper },
  );

  return { ...result, store };
}

function makeDraft(overrides: Partial<ProductDraft> = {}): ProductDraft {
  return {
    schemaVersion: 1,
    values: {
      ...EMPTY_PRODUCT_FORM_VALUES,
      title: "Desk lamp",
      brand: "Lume",
      category: "home-decoration",
      description: "A warm brass desk lamp for evening reading.",
      price: "19.99",
      stock: "5",
      discount: "10",
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
      weight: "1.2",
      width: "20",
      height: "30",
      depth: "12",
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Contains a fragile glass shade.",
    },
    currentStep: 2,
    savedAt: "2026-12-17T10:00:00.000Z",
    ...overrides,
  };
}

function appendFocusTarget(tag: "input" | "button", id?: string, ariaLabel?: string) {
  const element = document.createElement(tag);
  element.setAttribute("data-test-focus", "true");
  if (id) element.id = id;
  if (ariaLabel) element.setAttribute("aria-label", ariaLabel);
  document.body.appendChild(element);
  return element;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  document.querySelectorAll("[data-test-focus]").forEach((element) => element.remove());
  vi.restoreAllMocks();
});

describe("useProductDraft", () => {
  it("hydrates blank without a prompt and saves each field change synchronously", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { result, store } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    expect(result.current.draft.isPromptOpen).toBe(false);
    expect(result.current.draft.draftTitle).toBe("Untitled product");
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();

    act(() => {
      result.current.methods.setValue("title", "Desk lamp");
    });

    const raw = window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const stored = readProductDraft();
    expect(stored).toMatchObject({
      schemaVersion: 1,
      currentStep: 1,
      values: { title: "Desk lamp" },
    });
    expect(Object.keys(stored?.values ?? {}).sort()).toEqual(
      Object.keys(EMPTY_PRODUCT_FORM_VALUES).sort(),
    );
    expect(Number.isNaN(Date.parse(stored?.savedAt ?? ""))).toBe(false);
    expect(store.getState().draft.savedDraft).toEqual(stored);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("saves currentStep on every step change", async () => {
    const { result } = renderDraftHook();
    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    act(() => {
      result.current.methods.setValue("title", "Desk lamp");
    });
    expect(readProductDraft()?.currentStep).toBe(1);

    act(() => {
      result.current.setCurrentStep(2);
    });
    expect(result.current.currentStep).toBe(2);
    expect(readProductDraft()?.currentStep).toBe(2);

    act(() => {
      result.current.setCurrentStep(4);
    });
    expect(readProductDraft()?.currentStep).toBe(4);
  });

  it("clears the draft when values return exactly to the empty defaults at step 1", async () => {
    const { result, store } = renderDraftHook();
    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    act(() => {
      result.current.methods.setValue("title", "Desk lamp");
    });
    expect(readProductDraft()).not.toBeNull();

    act(() => {
      result.current.methods.setValue("title", "");
    });

    expect(readProductDraft()).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("hydrates a stored draft, restores values and step, and pauses autosave while the prompt is open", async () => {
    const stored = makeDraft({
      values: { ...makeDraft().values, title: "  Oak desk  " },
      currentStep: 3,
    });
    writeProductDraft(stored);
    const { result, store } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    expect(result.current.draft.isPromptOpen).toBe(true);
    expect(result.current.draft.draftTitle).toBe("Oak desk");
    expect(result.current.currentStep).toBe(3);
    expect(result.current.methods.getValues()).toEqual(stored.values);
    expect(store.getState().draft.savedDraft).toEqual(stored);
    expect(readProductDraft()).toEqual(stored);

    act(() => {
      result.current.methods.setValue("title", "Changed while prompt open");
    });
    expect(readProductDraft()).toEqual(stored);
  });

  it("uses Untitled product for a blank stored draft title", async () => {
    const stored = makeDraft({ values: { ...makeDraft().values, title: "   " } });
    writeProductDraft(stored);
    const { result } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    expect(result.current.draft.draftTitle).toBe("Untitled product");
  });

  it("resumes with the stored values, step and storage untouched, focuses the restored step and resumes autosave", async () => {
    const stored = makeDraft();
    writeProductDraft(stored);
    const priceInput = appendFocusTarget("input", "product-wizard-price");
    const { result, store } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));
    act(() => {
      result.current.draft.resolveResume();
    });

    expect(result.current.draft.isPromptOpen).toBe(false);
    expect(result.current.currentStep).toBe(2);
    expect(result.current.methods.getValues()).toEqual(stored.values);
    expect(store.getState().draft.savedDraft).toEqual(stored);
    expect(readProductDraft()).toEqual(stored);
    await waitFor(() => expect(document.activeElement).toBe(priceInput));

    act(() => {
      result.current.methods.setValue("title", "Updated desk lamp");
    });
    expect(readProductDraft()?.values.title).toBe("Updated desk lamp");
  });

  it.each([
    [1, "product-wizard-title"],
    [2, "product-wizard-price"],
    [3, "product-wizard-weight"],
  ] as const)("focuses the first control of restored step %i", async (step, controlId) => {
    const stored = makeDraft({ currentStep: step });
    writeProductDraft(stored);
    const target = appendFocusTarget("input", controlId);
    const { result } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));
    act(() => {
      result.current.draft.resolveResume();
    });

    await waitFor(() => expect(document.activeElement).toBe(target));
  });

  it("focuses the first Review Edit button when resuming at step 4", async () => {
    const stored = makeDraft({ currentStep: 4 });
    writeProductDraft(stored);
    const editButton = appendFocusTarget("button", undefined, "Edit basic information");
    const { result } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));
    act(() => {
      result.current.draft.resolveResume();
    });

    await waitFor(() => expect(document.activeElement).toBe(editButton));
  });

  it("discards the draft from Redux and localStorage, resets to blank step 1, and focuses Product title", async () => {
    const stored = makeDraft();
    writeProductDraft(stored);
    const titleInput = appendFocusTarget("input", "product-wizard-title");
    const { result, store } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));
    act(() => {
      result.current.draft.resolveDiscard();
    });

    expect(result.current.draft.isPromptOpen).toBe(false);
    expect(result.current.currentStep).toBe(1);
    expect(result.current.methods.getValues()).toEqual(EMPTY_PRODUCT_FORM_VALUES);
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(readProductDraft()).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(titleInput));
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["wrong schema version", JSON.stringify({ ...makeDraft(), schemaVersion: 2 })],
  ])("ignores %s storage, removes the key and shows no prompt", async (_label, raw) => {
    window.localStorage.setItem(PRODUCT_DRAFT_STORAGE_KEY, raw);
    const { result, store } = renderDraftHook();

    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    expect(result.current.draft.isPromptOpen).toBe(false);
    expect(result.current.currentStep).toBe(1);
    expect(result.current.methods.getValues()).toEqual(EMPTY_PRODUCT_FORM_VALUES);
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("keeps the Redux draft and editing usable when localStorage writes throw", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { result, store } = renderDraftHook();
    await waitFor(() => expect(result.current.draft.hydrated).toBe(true));

    act(() => {
      result.current.methods.setValue("title", "Desk lamp");
    });

    expect(store.getState().draft.savedDraft?.values.title).toBe("Desk lamp");
    expect(readProductDraft()).toBeNull();
    act(() => {
      result.current.methods.setValue("brand", "Lume");
    });
    expect(result.current.methods.getValues("brand")).toBe("Lume");
  });
});
