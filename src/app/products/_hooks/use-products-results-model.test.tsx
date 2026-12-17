import { useCallback, useState } from "react";

import { act, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { productsApi } from "@/store/api/products-api";
import type { FiltersState } from "@/types/product.types";

import { buildQueryPlan, type QueryPlan } from "../_lib/query-plan";

import { useProductsResultsModel } from "./use-products-results-model";

import type { DirectoryMeta } from "../_lib/results-state";

const FILTERS: FiltersState = { search: "", category: null, sort: null, page: 1 };

type HarnessProps = {
  plan: QueryPlan;
  onMeta: () => void;
};

function ModelHarness({ plan, onMeta }: HarnessProps) {
  const [meta, setMeta] = useState<DirectoryMeta>({
    planKey: null,
    total: null,
    categorySlugs: null,
  });
  const handleMeta = useCallback(
    (action: Parameters<typeof setMeta>[0]) => {
      onMeta();
      setMeta(action);
    },
    [onMeta],
  );
  useProductsResultsModel({ plan, filters: FILTERS, onMeta: handleMeta });
  return <p>{meta.planKey === null ? "initial" : "reported"}</p>;
}

describe("useProductsResultsModel", () => {
  it("does not report meta again when only the plan object identity changes", async () => {
    const store = makeStore();
    await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
    await store.dispatch(productsApi.endpoints.getCategories.initiate());
    const onMeta = vi.fn();

    const view = render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(FILTERS)}
          onMeta={onMeta}
        />
      </Provider>,
    );

    await waitFor(() => expect(onMeta).toHaveBeenCalledTimes(1));

    act(() => {
      view.rerender(
        <Provider store={store}>
          <ModelHarness
            plan={buildQueryPlan(FILTERS)}
            onMeta={onMeta}
          />
        </Provider>,
      );
    });
    act(() => {
      view.rerender(
        <Provider store={store}>
          <ModelHarness
            plan={buildQueryPlan(FILTERS)}
            onMeta={onMeta}
          />
        </Provider>,
      );
    });

    expect(onMeta).toHaveBeenCalledTimes(1);
  });
});
