import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeStore, type AppStore } from "@/store";
import { clearFilters, setCategory, setPage, setSearch, setSort } from "@/store/filters-slice";

import { useProductsQueryParams } from "./use-products-query-params";

// __NAV__
const nav = vi.hoisted(() => ({
  search: "",
  pathname: "/products",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

// __HELPERS__
type ProbeProps = {
  total?: number | null;
  categorySlugs?: readonly string[] | null;
};

function Probe({ total = null, categorySlugs = null }: ProbeProps) {
  const { ready } = useProductsQueryParams({ total, categorySlugs });
  return <p role="status">{ready ? "ready" : "hydrating"}</p>;
}

function renderProbe(store: AppStore, props: ProbeProps = {}) {
  return render(
    <Provider store={store}>
      <Probe {...props} />
    </Provider>,
  );
}

beforeEach(() => {
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
});

describe("useProductsQueryParams", () => {
  it("hydrates all four values from a canonical deep link without writing the URL", () => {
    nav.search = "search=phone&category=smartphones&sort=price_desc&page=2";
    const store = makeStore();

    renderProbe(store);

    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "smartphones",
      sort: "price_desc",
      page: 2,
    });
    expect(screen.getByRole("status")).toHaveTextContent("ready");
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("replaces /products with /products?page=1 when the page is missing", () => {
    nav.search = "";
    const store = makeStore();

    renderProbe(store);

    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(nav.replace).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("sanitises invalid sort, bad page and extra params with one replace", () => {
    nav.search = "sort=popular&page=0&viewMode=cards";
    const store = makeStore();

    renderProbe(store);

    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(nav.replace).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("mirrors each committed user action to the URL with exactly one push", () => {
    nav.search = "page=1";
    const store = makeStore();
    const view = renderProbe(store);

    act(() => {
      store.dispatch(setSearch("phone"));
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenLastCalledWith("/products?search=phone&page=1", { scroll: false });

    nav.search = "search=phone&page=1";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    expect(nav.push).toHaveBeenCalledTimes(1);

    act(() => {
      store.dispatch(setCategory("beauty"));
    });
    expect(nav.push).toHaveBeenCalledTimes(2);
    expect(nav.push).toHaveBeenLastCalledWith("/products?search=phone&category=beauty&page=1", {
      scroll: false,
    });

    nav.search = "search=phone&category=beauty&page=1";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    act(() => {
      store.dispatch(setSort("price_asc"));
    });
    expect(nav.push).toHaveBeenCalledTimes(3);
    expect(nav.push).toHaveBeenLastCalledWith(
      "/products?search=phone&category=beauty&sort=price_asc&page=1",
      { scroll: false },
    );

    nav.search = "search=phone&category=beauty&sort=price_asc&page=1";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    act(() => {
      store.dispatch(setPage(2));
    });
    expect(nav.push).toHaveBeenCalledTimes(4);
    expect(nav.push).toHaveBeenLastCalledWith(
      "/products?search=phone&category=beauty&sort=price_asc&page=2",
      { scroll: false },
    );

    nav.search = "search=phone&category=beauty&sort=price_asc&page=2";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    act(() => {
      store.dispatch(clearFilters());
    });
    expect(nav.push).toHaveBeenCalledTimes(5);
    expect(nav.push).toHaveBeenLastCalledWith("/products?page=1", { scroll: false });
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("clamps an out-of-range page in Redux and replaces the URL", () => {
    nav.search = "page=3";
    const store = makeStore();

    renderProbe(store, { total: 5 });

    expect(store.getState().filters.page).toBe(1);
    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(nav.replace).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("hydrates Redux on Back and Forward without writing the URL or looping", () => {
    nav.search = "search=phone&page=1";
    const store = makeStore();
    const view = renderProbe(store);

    expect(store.getState().filters.search).toBe("phone");
    nav.search = "page=1";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    expect(store.getState().filters.search).toBe("");
    expect(nav.push).toHaveBeenCalledTimes(0);
    expect(nav.replace).toHaveBeenCalledTimes(0);

    nav.search = "search=phone&page=1";
    view.rerender(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    expect(store.getState().filters.search).toBe("phone");
    expect(nav.push).toHaveBeenCalledTimes(0);
    expect(nav.replace).toHaveBeenCalledTimes(0);
  });

  it("does not clamp when the page is valid or total is unknown", () => {
    nav.search = "page=2";
    const store = makeStore();
    const view = renderProbe(store, { total: null });

    expect(store.getState().filters.page).toBe(2);

    view.rerender(
      <Provider store={store}>
        <Probe total={194} />
      </Provider>,
    );
    expect(store.getState().filters.page).toBe(2);
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("keeps an unvalidated category slug while the category list is unavailable", () => {
    nav.search = "category=galaxy&page=1";
    const store = makeStore();

    renderProbe(store, { categorySlugs: null });

    expect(store.getState().filters.category).toBe("galaxy");
    expect(nav.replace).not.toHaveBeenCalled();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("drops an unknown category slug once the category list resolves, keeping the page", () => {
    nav.search = "category=unknown&page=2";
    const store = makeStore();
    const view = renderProbe(store, { categorySlugs: null });

    expect(store.getState().filters.category).toBe("unknown");

    view.rerender(
      <Provider store={store}>
        <Probe categorySlugs={["beauty", "smartphones"]} />
      </Provider>,
    );

    expect(store.getState().filters.category).toBeNull();
    expect(store.getState().filters.page).toBe(2);
    expect(nav.replace).toHaveBeenCalledWith("/products?page=2", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });
});
