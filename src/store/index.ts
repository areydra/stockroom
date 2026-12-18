import { configureStore } from "@reduxjs/toolkit";

import { productsApi } from "./api/products-api";
import { filtersReducer } from "./filters-slice";
import { productDraftReducer } from "./product-draft-slice";
import { sessionEditsReducer } from "./session-edits-slice";
import { uiReducer } from "./ui-slice";

export function makeStore() {
  return configureStore({
    reducer: {
      filters: filtersReducer,
      ui: uiReducer,
      draft: productDraftReducer,
      sessionEdits: sessionEditsReducer,
      api: productsApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(productsApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
