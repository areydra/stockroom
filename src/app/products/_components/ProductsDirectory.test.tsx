import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { API_ORIGIN } from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";

import { ProductsDirectory } from "./ProductsDirectory";

const nav = vi.hoisted(() => ({
  search: "page=1",
  pathname: "/products",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

afterEach(() => {
  vi.useRealTimers();
  nav.search = "page=1";
  nav.push.mockReset();
  nav.replace.mockReset();
});

describe("ProductsDirectory", () => {
  it("renders the toolbar and the twelve-item skeleton inside a main landmark", () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search products" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table view" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
  });

  it("debounces the search into Redux and mirrors it to the URL once", () => {
    vi.useFakeTimers();
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );
    expect(nav.push).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), {
      target: { value: "phone" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(store.getState().filters.search).toBe("phone");
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?search=phone&page=1", { scroll: false });
  });

  it("switches the skeleton to the card layout when cards view is pressed", () => {
    const store = makeStore();
    const { container } = render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));

    expect(store.getState().ui.viewMode).toBe("cards");
    const items = Array.from(container.querySelectorAll("li"));
    expect(items).toHaveLength(12);
    expect(items.some((item) => item.className.includes("h-[234px]"))).toBe(true);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("mirrors a desktop category choice to the canonical URL with exactly one push", async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    fireEvent.click(await screen.findByRole("option", { name: "Laptops" }));

    expect(store.getState().filters.category).toBe("laptops");
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?category=laptops&page=1", {
      scroll: false,
    });
  });

  it("drawer Apply with category and sort dispatches once-canonical mirrored URL in one push", async () => {
    nav.search = "search=phone&page=2";
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    await screen.findByRole("option", { name: "Laptops" });
    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));
    nav.push.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "laptops",
      sort: "price_asc",
      page: 1,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith(
      "/products?search=phone&category=laptops&sort=price_asc&page=1",
      { scroll: false },
    );
  });

  it("keeps the list usable on category failure and refetches only categories on Retry", async () => {
    let categoryRequests = 0;
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, () => {
        categoryRequests += 1;
        return HttpResponse.error();
      }),
    );
    nav.search = "category=smartphones&page=1";
    const store = makeStore();
    const { container } = render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    expect(await screen.findByText("Couldn't load categories")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smartphones" })).toBeInTheDocument();
    expect(store.getState().filters.category).toBe("smartphones");
    await waitFor(() => {
      expect(container.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
    });
    expect(screen.queryByText("Couldn't load products")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(categoryRequests).toBe(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(categoryRequests).toBe(2);
    });
  });
});
