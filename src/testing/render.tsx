import type { ReactElement } from "react";

import { render } from "@testing-library/react";
import { Provider } from "react-redux";

import { makeStore } from "@/store";
import type { AppStore } from "@/store";

export type RenderWithStoreOptions = {
  store?: AppStore;
};

export function renderWithStore(ui: ReactElement, options: RenderWithStoreOptions = {}) {
  const store = options.store ?? makeStore();
  function wrap(next: ReactElement) {
    return <Provider store={store}>{next}</Provider>;
  }
  const result = render(wrap(ui));
  return {
    ...result,
    store,
    rerender: (next: ReactElement) => result.rerender(wrap(next)),
  };
}
