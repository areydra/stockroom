import { createSlice } from "@reduxjs/toolkit";

import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import type { CreateProductRequest, Product } from "@/types/product.types";

import type { PayloadAction } from "@reduxjs/toolkit";

export type ProductDraft = {
  schemaVersion: 1;
  values: ProductWizardFormValues;
  currentStep: ProductWizardStep;
  savedAt: string;
};

export type PendingCreate = {
  product: Product;
  request: CreateProductRequest;
  queuedAt: number;
};

export type ProductDraftState = {
  savedDraft: ProductDraft | null;
  pendingCreate: PendingCreate | null;
  sessionLocalCreated: boolean;
};

export const initialProductDraftState: ProductDraftState = {
  savedDraft: null,
  pendingCreate: null,
  sessionLocalCreated: false,
};

const productDraftSlice = createSlice({
  name: "draft",
  initialState: initialProductDraftState,
  reducers: {
    hydrateDraft(state, action: PayloadAction<ProductDraft | null>) {
      state.savedDraft = action.payload;
    },
    saveDraft(state, action: PayloadAction<ProductDraft>) {
      state.savedDraft = action.payload;
    },
    discardDraft(state) {
      state.savedDraft = null;
    },
    queueCreate(state, action: PayloadAction<PendingCreate>) {
      if (state.pendingCreate === null) {
        state.pendingCreate = action.payload;
      }
    },
    clearPendingCreate(state) {
      state.pendingCreate = null;
    },
    completeCreate(state) {
      state.savedDraft = null;
      state.pendingCreate = null;
      state.sessionLocalCreated = true;
    },
  },
});

export const {
  hydrateDraft,
  saveDraft,
  discardDraft,
  queueCreate,
  clearPendingCreate,
  completeCreate,
} = productDraftSlice.actions;

export const productDraftReducer = productDraftSlice.reducer;

type StateWithDraft = { draft: ProductDraftState };

export const selectSavedDraft = (state: StateWithDraft): ProductDraft | null =>
  state.draft.savedDraft;

export const selectPendingCreate = (state: StateWithDraft): PendingCreate | null =>
  state.draft.pendingCreate;

export const selectSessionLocalCreated = (state: StateWithDraft): boolean =>
  state.draft.sessionLocalCreated;

export const selectDraftTitle = (state: StateWithDraft): string => {
  const title = state.draft.savedDraft?.values.title.trim() ?? "";
  return title.length > 0 ? title : "Untitled product";
};
