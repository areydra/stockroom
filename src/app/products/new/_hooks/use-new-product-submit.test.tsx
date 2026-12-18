import type { ReactNode } from "react";

import { act, renderHook, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES, toProductRequest } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import {
  allocateSessionIdentity,
  buildCreatedProduct,
  resetSessionProductSequenceForTests,
} from "@/lib/session-product";
import { makeStore } from "@/store";
import type { AppStore } from "@/store";
import { queueCreate } from "@/store/product-draft-slice";

import { useNewProductSubmit } from "./use-new-product-submit";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

const VALID_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "  Desk lamp  ",
  brand: "  Lume  ",
  category: "home-decoration",
  description: "  A warm brass desk lamp for evening reading.  ",
  price: "19.99",
  stock: "5",
  discount: "",
  variations: [{ color: "  Red  ", size: "  M  ", sku: "SKU-RED-1001", extraPrice: "" }],
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
};

function renderSubmitHook(options: { primingSucceeded: boolean; store?: AppStore }) {
  const store = options.store ?? makeStore();

  function wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  }

  const result = renderHook(
    () => {
      const methods = useForm<ProductWizardFormValues>({ defaultValues: VALID_VALUES });
      const submit = useNewProductSubmit({
        methods,
        primingSucceeded: options.primingSucceeded,
      });
      return { methods, submit };
    },
    { wrapper },
  );

  return { ...result, store };
}

beforeEach(() => {
  window.localStorage.clear();
  nav.push.mockReset();
  nav.replace.mockReset();
  resetSessionProductSequenceForTests();
});

describe("useNewProductSubmit", () => {
  it("is not ready until priming succeeds and ignores submits while not ready", () => {
    const { result, store } = renderSubmitHook({ primingSucceeded: false });

    expect(result.current.submit.isReadyToSave).toBe(false);
    expect(result.current.submit.isSubmitting).toBe(false);

    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
    });

    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("ignores submit while a pending create already exists", () => {
    const store = makeStore();
    const existingProduct = buildCreatedProduct(VALID_VALUES, { id: -9, sku: "HOM-LUM-DES-009" });
    store.dispatch(
      queueCreate({
        product: existingProduct,
        request: toProductRequest(VALID_VALUES),
        queuedAt: Date.now(),
      }),
    );
    const { result } = renderSubmitHook({ primingSucceeded: true, store });

    expect(result.current.submit.isReadyToSave).toBe(false);
    expect(result.current.submit.isSubmitting).toBe(true);

    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
    });

    expect(store.getState().draft.pendingCreate?.product.id).toBe(-9);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("ignores values that fail whole-schema validation", () => {
    const { result, store } = renderSubmitHook({ primingSucceeded: true });

    act(() => {
      result.current.submit.handleSubmit({ ...VALID_VALUES, title: "Al" });
    });

    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("saves the Step 4 draft, builds the request and session product, queues one handoff and navigates", () => {
    const { result, store } = renderSubmitHook({ primingSucceeded: true });

    expect(result.current.submit.isReadyToSave).toBe(true);

    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
    });

    const draft = store.getState().draft.savedDraft;
    expect(draft).toMatchObject({
      schemaVersion: 1,
      currentStep: 4,
      values: VALID_VALUES,
    });
    expect(Number.isNaN(Date.parse(draft?.savedAt ?? ""))).toBe(false);
    expect(readProductDraft()).toEqual(draft);

    const pending = store.getState().draft.pendingCreate;
    expect(pending).not.toBeNull();
    expect(pending?.request).toEqual({
      title: "Desk lamp",
      brand: "Lume",
      category: "home-decoration",
      description: "A warm brass desk lamp for evening reading.",
      price: 19.99,
      stock: 5,
      discountPercentage: 0,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
      weight: 1.2,
      dimensions: { width: 20, height: 30, depth: 12 },
      requiresSpecialHandling: false,
    });
    expect(pending?.request).not.toHaveProperty("hazardousMaterialDisclaimer");
    expect(pending?.request).not.toHaveProperty("specialShippingNotes");

    expect(pending?.product).toMatchObject({
      id: -1,
      sku: "HOM-LUM-DES-001",
      title: "Desk lamp",
      brand: "Lume",
      category: "home-decoration",
      description: "A warm brass desk lamp for evening reading.",
      price: 19.99,
      discountPercentage: 0,
      rating: 0,
      stock: 5,
      availabilityStatus: "Low Stock",
      thumbnail: "",
      weight: 1.2,
      dimensions: { width: 20, height: 30, depth: 12 },
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
      requiresSpecialHandling: false,
      isSessionLocal: true,
    });
    expect(pending?.product).not.toHaveProperty("hazardousMaterialDisclaimer");
    expect(pending?.product).not.toHaveProperty("specialShippingNotes");
    expect(typeof pending?.queuedAt).toBe("number");
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(result.current.submit.isSubmitting).toBe(true);
    expect(result.current.submit.isReadyToSave).toBe(false);
  });

  it("includes conditional handling fields only when fragile handling is on", () => {
    const values: ProductWizardFormValues = {
      ...VALID_VALUES,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "  Contains a fragile glass shade.  ",
    };
    const { result, store } = renderSubmitHook({ primingSucceeded: true });

    act(() => {
      result.current.submit.handleSubmit(values);
    });

    const pending = store.getState().draft.pendingCreate;
    expect(pending?.request).toMatchObject({
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Contains a fragile glass shade.",
    });
    expect(pending?.product).toMatchObject({
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Contains a fragile glass shade.",
    });
  });

  it("does not queue or navigate twice on a repeated submit", async () => {
    const { result, store } = renderSubmitHook({ primingSucceeded: true });

    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
    });
    await waitFor(() => expect(result.current.submit.isSubmitting).toBe(true));
    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
    });

    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(store.getState().draft.pendingCreate?.product.id).toBe(-1);
    expect(store.getState().draft.pendingCreate?.product.sku).toBe("HOM-LUM-DES-001");
  });

  it("guards a batched double submit so one handoff and one session identity are allocated", () => {
    const { result, store } = renderSubmitHook({ primingSucceeded: true });

    act(() => {
      result.current.submit.handleSubmit(VALID_VALUES);
      result.current.submit.handleSubmit(VALID_VALUES);
    });

    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(store.getState().draft.pendingCreate?.product.id).toBe(-1);
    expect(store.getState().draft.pendingCreate?.product.sku).toBe("HOM-LUM-DES-001");
    expect(allocateSessionIdentity(VALID_VALUES).id).toBe(-2);
    expect(result.current.submit.isSubmitting).toBe(true);
  });
});
