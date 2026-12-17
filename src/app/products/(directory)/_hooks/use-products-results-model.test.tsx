import { useCallback, useState } from "react";

import { act, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { patchProductCreate, patchProductDelete } from "@/store/api/cache-patch";
import { productsApi, toProduct } from "@/store/api/products-api";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import type { FiltersState, Product } from "@/types/product.types";

import { buildQueryPlan, type QueryPlan } from "../_lib/query-plan";

import { useProductsResultsModel } from "./use-products-results-model";

import type { DirectoryMeta } from "../_lib/results-state";

const FILTERS: FiltersState = { search: "", category: null, sort: null, page: 1 };

type HarnessProps = {
  plan: QueryPlan;
  onMeta: () => void;
  onVisible?: (products: readonly Product[]) => void;
};

function ModelHarness({ plan, onMeta, onVisible }: HarnessProps) {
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
  const model = useProductsResultsModel({ plan, filters: FILTERS, onMeta: handleMeta });
  if (onVisible) onVisible(model.visibleProducts);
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

  it("shows PAGE_SIZE server rows and reveals the retained row after the session row is deleted", async () => {
    const store = makeStore();
    await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
    await store.dispatch(productsApi.endpoints.getCategories.initiate());
    const raw = PRODUCT_FIXTURES[0];
    if (!raw) throw new Error("Expected a product fixture");
    const sessionProduct: Product = {
      ...toProduct(raw),
      id: -77,
      title: "Session Visible Product",
      sku: "SKU-NEW-0077",
      isSessionLocal: true,
    };
    patchProductCreate(store, sessionProduct);
    const onMeta = vi.fn();
    let visible: readonly Product[] = [];

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(FILTERS)}
          onMeta={onMeta}
          onVisible={(products) => {
            visible = products;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      expect(visible).toHaveLength(12);
    });
    expect(visible[0]?.id).toBe(-77);
    expect(visible.some((product) => product.id === 12)).toBe(false);

    act(() => {
      patchProductDelete(store, -77);
    });

    await waitFor(() => {
      expect(visible.some((product) => product.id === 12)).toBe(true);
    });
    expect(visible).toHaveLength(12);
    expect(visible.some((product) => product.id === -77)).toBe(false);
  });
});
