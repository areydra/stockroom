import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";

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
});
