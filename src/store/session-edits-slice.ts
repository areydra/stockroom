import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Product } from "@/types/product.types";

export type SessionEditsState = {
  byId: Record<number, Product>;
};

const initialState: SessionEditsState = {
  byId: {},
};

const sessionEditsSlice = createSlice({
  name: "sessionEdits",
  initialState,
  reducers: {
    recordSessionEdit(state, action: PayloadAction<Product>) {
      state.byId[action.payload.id] = action.payload;
    },
  },
});

export const { recordSessionEdit } = sessionEditsSlice.actions;
export const sessionEditsReducer = sessionEditsSlice.reducer;

export function selectSessionEdit(
  state: { sessionEdits: SessionEditsState },
  productId: number,
): Product | null {
  return state.sessionEdits.byId[productId] ?? null;
}
