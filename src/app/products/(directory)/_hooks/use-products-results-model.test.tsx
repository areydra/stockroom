import { useCallback, useState } from "react";

import { act, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import {
  patchProductCreate,
  patchProductDelete,
  patchProductUpdate,
} from "@/store/api/cache-patch";
import { productsApi, toProduct } from "@/store/api/products-api";
import { completeCreate } from "@/store/product-draft-slice";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import { getRequestLog, getRequestRecords, resetRequestLog } from "@/testing/msw/handlers";
import type { FiltersState, Product } from "@/types/product.types";

import { buildQueryPlan, type QueryPlan } from "../_lib/query-plan";

import { useProductsResultsModel } from "./use-products-results-model";

import type { DirectoryMeta } from "../_lib/results-state";
import type { ProductsResultsModel } from "./use-products-results-model";

const FILTERS: FiltersState = { search: "", category: null, sort: null, page: 1 };

type HarnessProps = {
  plan: QueryPlan;
  filters?: FiltersState;
  onMeta: () => void;
  onVisible?: (products: readonly Product[]) => void;
  onModel?: (model: ProductsResultsModel) => void;
};

function ModelHarness({ plan, filters = FILTERS, onMeta, onVisible, onModel }: HarnessProps) {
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
  const model = useProductsResultsModel({ plan, filters, onMeta: handleMeta });
  if (onVisible) onVisible(model.visibleProducts);
  if (onModel) onModel(model);
  return <p>{meta.planKey === null ? "initial" : "reported"}</p>;
}

async function seedSessionStore(): Promise<{
  store: ReturnType<typeof makeStore>;
  sessionProduct: Product;
}> {
  const store = makeStore();
  await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
  await store.dispatch(productsApi.endpoints.getCategories.initiate());
  const raw = PRODUCT_FIXTURES[0];
  if (!raw) throw new Error("Expected a product fixture");
  const sessionProduct: Product = {
    ...toProduct(raw),
    id: -91,
    title: "Session Search Lamp",
    category: "laptops",
    price: 0.01,
    sku: "LAP-ESS-SES-091",
    isSessionLocal: true,
  };
  patchProductCreate(store, sessionProduct);
  store.dispatch(completeCreate());
  resetRequestLog();
  return { store, sessionProduct };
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
      sku: "BEA-ESS-SES-077",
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

  it("overlays matching session rows in the search-only view with a full search query", async () => {
    const { store } = await seedSessionStore();
    const searchFilters: FiltersState = { search: "  lamp  ", category: null, sort: null, page: 1 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(searchFilters)}
          filters={searchFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.visibleProducts[0]?.id).toBe(-91);
      expect(model.state).toBe("ready");
    });
    const model = latest;
    if (!model) throw new Error("Expected model snapshot");
    expect(model.visibleProducts.length).toBeGreaterThan(1);
    const serverData = productsApi.endpoints.searchProducts.select({ q: "lamp", limit: 0 })(
      store.getState(),
    ).data;
    expect(model.pagination.total).toBe((serverData?.total ?? 0) + 1);

    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products/search");
    expect(requests[0]?.search).toContain("q=lamp");
    expect(requests[0]?.search).toContain("limit=0");
    expect(requests[0]?.search).not.toContain("skip=");
  });

  it("overlays matching session rows in the category-only view and drops them after a local category edit", async () => {
    const { store, sessionProduct } = await seedSessionStore();
    const categoryFilters: FiltersState = { search: "", category: "laptops", sort: null, page: 1 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(categoryFilters)}
          filters={categoryFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.visibleProducts[0]?.id).toBe(-91);
      expect(model.state).toBe("ready");
    });
    const serverData = productsApi.endpoints.getProductsByCategory.select({
      slug: "laptops",
      limit: 0,
    })(store.getState()).data;
    const serverTotal = serverData?.total ?? 0;
    const loaded = latest;
    if (!loaded) throw new Error("Expected model snapshot");
    expect(loaded.pagination.total).toBe(serverTotal + 1);
    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products/category/laptops");
    expect(requests[0]?.search).toContain("limit=0");
    expect(requests[0]?.search).not.toContain("skip=");

    act(() => {
      patchProductUpdate(store, { ...sessionProduct, category: "beauty" });
    });

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.visibleProducts.some((product) => product.id === -91)).toBe(false);
      expect(model.pagination.total).toBe(serverTotal);
    });
    expect(getRequestRecords().filter((record) => record.method === "GET")).toHaveLength(1);
  });

  it("sorts session rows with server rows in the sort-only view using a full sorted request", async () => {
    const { store } = await seedSessionStore();
    const sortFilters: FiltersState = { search: "", category: null, sort: "price_asc", page: 1 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(sortFilters)}
          filters={sortFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.visibleProducts[0]?.id).toBe(-91);
      expect(model.state).toBe("ready");
    });
    const model = latest;
    if (!model) throw new Error("Expected model snapshot");
    expect(model.pagination.total).toBe(195);
    expect(model.visibleProducts).toHaveLength(12);
    for (let index = 1; index < model.visibleProducts.length; index += 1) {
      const previous = model.visibleProducts[index - 1];
      const current = model.visibleProducts[index];
      if (previous && current) expect(current.price).toBeGreaterThanOrEqual(previous.price);
    }

    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products");
    expect(requests[0]?.search).toContain("limit=0");
    expect(requests[0]?.search).toContain("sortBy=price");
    expect(requests[0]?.search).toContain("order=asc");
    expect(requests[0]?.search).not.toContain("skip=");
  });

  it("places a sorted session row on the correct last page with the combined total", async () => {
    const { store } = await seedSessionStore();
    const sortFilters: FiltersState = { search: "", category: null, sort: "price_desc", page: 17 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(sortFilters)}
          filters={sortFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.state).toBe("ready");
      expect(model.pagination.total).toBe(195);
    });
    const model = latest;
    if (!model) throw new Error("Expected model snapshot");
    expect(model.visibleProducts).toHaveLength(3);
    expect(model.visibleProducts[model.visibleProducts.length - 1]?.id).toBe(-91);
    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products");
    expect(requests[0]?.search).toContain("limit=0");
    expect(requests[0]?.search).toContain("sortBy=price");
    expect(requests[0]?.search).toContain("order=desc");
    expect(requests[0]?.search).not.toContain("skip=");
  });

  it("overlays session rows in the combined search, category and sort client view", async () => {
    const { store } = await seedSessionStore();
    const combinedFilters: FiltersState = {
      search: "lamp",
      category: "laptops",
      sort: "price_asc",
      page: 1,
    };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(combinedFilters)}
          filters={combinedFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.state).toBe("ready");
      expect(model.visibleProducts.some((product) => product.id === -91)).toBe(true);
    });
    const model = latest;
    if (!model) throw new Error("Expected model snapshot");
    expect(model.visibleProducts[0]?.id).toBe(-91);
    const serverData = productsApi.endpoints.searchProducts.select({ q: "lamp", limit: 0 })(
      store.getState(),
    ).data;
    const serverLaptopCount = (serverData?.products ?? []).filter(
      (product) => product.category === "laptops",
    ).length;
    expect(model.pagination.total).toBe(serverLaptopCount + 1);
    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products/search");
    expect(requests[0]?.search).toContain("q=lamp");
    expect(requests[0]?.search).toContain("limit=0");
    expect(requests[0]?.search).not.toContain("skip=");
  });

  it("removes the last session row from a filtered view without refetching or mutating over HTTP", async () => {
    const { store } = await seedSessionStore();
    const searchFilters: FiltersState = { search: "session", category: null, sort: null, page: 1 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(searchFilters)}
          filters={searchFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.state).toBe("ready");
      expect(model.visibleProducts).toHaveLength(1);
      expect(model.visibleProducts[0]?.id).toBe(-91);
    });
    resetRequestLog();

    act(() => {
      patchProductDelete(store, -91);
    });

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.visibleProducts).toHaveLength(0);
      expect(model.state).toBe("empty");
      expect(model.pagination.total).toBe(0);
    });
    expect(getRequestLog()).toHaveLength(0);
  });

  it("keeps the Phase 1 paged search request when no session create occurred", async () => {
    const store = makeStore();
    await store.dispatch(productsApi.endpoints.getCategories.initiate());
    resetRequestLog();
    const searchFilters: FiltersState = { search: "phone", category: null, sort: null, page: 1 };
    let latest: ProductsResultsModel | undefined;

    render(
      <Provider store={store}>
        <ModelHarness
          plan={buildQueryPlan(searchFilters)}
          filters={searchFilters}
          onMeta={vi.fn()}
          onModel={(model) => {
            latest = model;
          }}
        />
      </Provider>,
    );

    await waitFor(() => {
      const model = latest;
      if (!model) throw new Error("Expected model snapshot");
      expect(model.state).toBe("ready");
      expect(model.visibleProducts.length).toBeGreaterThan(0);
    });
    const model = latest;
    if (!model) throw new Error("Expected model snapshot");
    expect(model.visibleProducts.every((product) => product.id > 0)).toBe(true);
    const requests = getRequestRecords().filter((record) => record.method === "GET");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products/search");
    expect(requests[0]?.search).toContain("limit=12");
    expect(requests[0]?.search).toContain("skip=0");
  });
});
