import { describe, expect, it } from "vitest";

import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import {
  clearPendingCreate,
  completeCreate,
  discardDraft,
  hydrateDraft,
  initialProductDraftState,
  productDraftReducer,
  queueCreate,
  saveDraft,
  selectDraftTitle,
  selectPendingCreate,
  selectSavedDraft,
  selectSessionLocalCreated,
} from "./product-draft-slice";

import type { PendingCreate, ProductDraft } from "./product-draft-slice";

const DRAFT: ProductDraft = {
  schemaVersion: 1,
  values: { ...EMPTY_PRODUCT_FORM_VALUES, title: "  Spec Probe Widget  " },
  currentStep: 2,
  savedAt: "2026-12-17T10:00:00.000Z",
};

const PRODUCT: Product = {
  id: -1,
  title: "Spec Probe Widget",
  description: "A sturdy probe widget for testing draft state.",
  category: "smartphones",
  price: 19.99,
  discountPercentage: 0,
  rating: 0,
  stock: 7,
  brand: "ProbeCo",
  sku: "SMA-PRO-SPE-001",
  weight: 0.5,
  dimensions: { width: 10, height: 20, depth: 30 },
  availabilityStatus: "Low Stock",
  thumbnail: "",
  variations: [],
  requiresSpecialHandling: false,
  isSessionLocal: true,
};

const REQUEST: UpdateProductRequest = {
  title: "Spec Probe Widget",
  brand: "ProbeCo",
  category: "smartphones",
  description: "A sturdy probe widget for testing draft state.",
  price: 19.99,
  stock: 7,
  discountPercentage: 0,
  variations: [],
  weight: 0.5,
  dimensions: { width: 10, height: 20, depth: 30 },
  requiresSpecialHandling: false,
};

const PENDING: PendingCreate = { product: PRODUCT, request: REQUEST, queuedAt: 1_700_000_000_000 };

function stateWith(patch: Partial<typeof initialProductDraftState> = {}) {
  return { ...initialProductDraftState, ...patch };
}

describe("productDraftSlice", () => {
  it("starts with no saved draft, no pending create and no session-local flag", () => {
    expect(productDraftReducer(undefined, { type: "init" })).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: false,
    });
  });

  it("hydrates, saves and discards the saved draft", () => {
    const hydrated = productDraftReducer(initialProductDraftState, hydrateDraft(DRAFT));
    expect(hydrated.savedDraft).toEqual(DRAFT);

    const replaced = productDraftReducer(hydrated, saveDraft({ ...DRAFT, currentStep: 4 }));
    expect(replaced.savedDraft?.currentStep).toBe(4);

    expect(productDraftReducer(replaced, discardDraft()).savedDraft).toBeNull();
    expect(productDraftReducer(hydrated, hydrateDraft(null)).savedDraft).toBeNull();
  });

  it("queues one create handoff, ignores a second, clears it, and completes both", () => {
    const queued = productDraftReducer(stateWith({ savedDraft: DRAFT }), queueCreate(PENDING));
    expect(queued.pendingCreate).toEqual(PENDING);

    const secondPayload: PendingCreate = {
      ...PENDING,
      queuedAt: 1_700_000_100_000,
      product: { ...PRODUCT, id: -2, sku: "SMA-PRO-SPE-002" },
    };
    const ignored = productDraftReducer(queued, queueCreate(secondPayload));
    expect(ignored.pendingCreate).toEqual(PENDING);

    expect(productDraftReducer(queued, clearPendingCreate()).pendingCreate).toBeNull();

    const completed = productDraftReducer(queued, completeCreate());
    expect(completed).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: true,
    });
  });

  it("marks sessionLocalCreated on completeCreate and keeps it through later local cleanup", () => {
    const initial = productDraftReducer(undefined, { type: "init" });
    expect(selectSessionLocalCreated({ draft: initial })).toBe(false);

    const completed = productDraftReducer(initial, completeCreate());
    expect(selectSessionLocalCreated({ draft: completed })).toBe(true);

    expect(productDraftReducer(completed, clearPendingCreate()).sessionLocalCreated).toBe(true);
    expect(productDraftReducer(completed, discardDraft()).sessionLocalCreated).toBe(true);
    expect(productDraftReducer(completed, queueCreate(PENDING)).sessionLocalCreated).toBe(true);

    const afterSave = productDraftReducer(completed, saveDraft(DRAFT));
    expect(afterSave.sessionLocalCreated).toBe(true);
    expect(afterSave.savedDraft).toEqual(DRAFT);

    const afterHydrateNull = productDraftReducer(afterSave, hydrateDraft(null));
    expect(afterHydrateNull).toEqual({
      savedDraft: null,
      pendingCreate: null,
      sessionLocalCreated: true,
    });

    const completedAgain = productDraftReducer(
      stateWith({ savedDraft: DRAFT, pendingCreate: PENDING }),
      completeCreate(),
    );
    expect(productDraftReducer(completedAgain, completeCreate())).toEqual(completedAgain);
  });

  it("clears or replaces the draft without disturbing the queued handoff or session flag", () => {
    const base = stateWith({
      savedDraft: DRAFT,
      pendingCreate: PENDING,
      sessionLocalCreated: true,
    });

    expect(productDraftReducer(base, hydrateDraft(null))).toEqual({
      savedDraft: null,
      pendingCreate: PENDING,
      sessionLocalCreated: true,
    });
    expect(productDraftReducer(base, discardDraft())).toEqual({
      savedDraft: null,
      pendingCreate: PENDING,
      sessionLocalCreated: true,
    });

    const saved = productDraftReducer(base, saveDraft({ ...DRAFT, currentStep: 4 }));
    expect(saved.savedDraft?.currentStep).toBe(4);
    expect(saved.pendingCreate).toEqual(PENDING);
    expect(saved.sessionLocalCreated).toBe(true);

    expect(productDraftReducer(base, clearPendingCreate())).toEqual({
      savedDraft: DRAFT,
      pendingCreate: null,
      sessionLocalCreated: true,
    });
  });

  it("queues a fresh handoff after clear and keeps the draft intact", () => {
    const queued = productDraftReducer(stateWith({ savedDraft: DRAFT }), queueCreate(PENDING));
    expect(queued.savedDraft).toEqual(DRAFT);

    const cleared = productDraftReducer(queued, clearPendingCreate());
    const next: PendingCreate = {
      ...PENDING,
      queuedAt: 1_700_000_100_000,
      product: { ...PRODUCT, id: -2, sku: "SMA-PRO-SPE-002" },
    };

    expect(productDraftReducer(cleared, queueCreate(next))).toEqual({
      savedDraft: DRAFT,
      pendingCreate: next,
      sessionLocalCreated: false,
    });
  });

  it("does not mutate input state or payloads on any action", () => {
    const base = stateWith({
      savedDraft: DRAFT,
      pendingCreate: PENDING,
      sessionLocalCreated: true,
    });
    const baseSnapshot = structuredClone(base);

    productDraftReducer(base, hydrateDraft(null));
    productDraftReducer(base, saveDraft({ ...DRAFT, currentStep: 4 }));
    productDraftReducer(base, discardDraft());
    productDraftReducer(base, queueCreate({ ...PENDING, queuedAt: 1_700_000_200_000 }));
    productDraftReducer(base, clearPendingCreate());
    productDraftReducer(base, completeCreate());
    expect(base).toEqual(baseSnapshot);

    const payloadDraft = structuredClone(DRAFT);
    const payloadSnapshot = structuredClone(payloadDraft);
    const saved = productDraftReducer(initialProductDraftState, saveDraft(payloadDraft));
    expect(payloadDraft).toEqual(payloadSnapshot);
    expect(saved.savedDraft).toEqual(payloadDraft);

    const first = productDraftReducer(stateWith({ savedDraft: DRAFT }), queueCreate(PENDING));
    const second = productDraftReducer(stateWith({ savedDraft: DRAFT }), queueCreate(PENDING));
    expect(second).toEqual(first);
  });

  it("exposes selectors for the draft, the pending handoff, and the trimmed title fallback", () => {
    const state = { draft: stateWith({ savedDraft: DRAFT, pendingCreate: PENDING }) };

    expect(selectSavedDraft(state)).toEqual(DRAFT);
    expect(selectPendingCreate(state)).toEqual(PENDING);
    expect(selectDraftTitle(state)).toBe("Spec Probe Widget");

    expect(
      selectDraftTitle({
        draft: stateWith({ savedDraft: { ...DRAFT, values: { ...DRAFT.values, title: "   " } } }),
      }),
    ).toBe("Untitled product");
    expect(selectDraftTitle({ draft: stateWith() })).toBe("Untitled product");
  });
});
