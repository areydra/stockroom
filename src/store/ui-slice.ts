import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ViewMode = "table" | "cards";

export type UiState = {
  viewMode: ViewMode;
};

export const initialUiState: UiState = {
  viewMode: "table",
};

const uiSlice = createSlice({
  name: "ui",
  initialState: initialUiState,
  reducers: {
    setViewMode(state, action: PayloadAction<ViewMode>) {
      if (state.viewMode === action.payload) return;
      state.viewMode = action.payload;
    },
  },
});

export const { setViewMode } = uiSlice.actions;

export const uiReducer = uiSlice.reducer;

export function selectViewMode(state: { ui: UiState }): ViewMode {
  return state.ui.viewMode;
}
