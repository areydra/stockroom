import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";

import { ProductsToolbar } from "./ProductsToolbar";

function renderToolbar(store = makeStore()) {
  render(
    <Provider store={store}>
      <ProductsToolbar />
    </Provider>,
  );
  return store;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("ProductsToolbar", () => {
  it("renders the search field and the view toggle", () => {
    renderToolbar();

    expect(screen.getByRole("searchbox", { name: "Search products" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table view" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cards view" })).toBeInTheDocument();
  });

  it("renders the category and sort controls and the phone Filters button", () => {
    renderToolbar();

    expect(screen.getByRole("button", { name: "All categories" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Default" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
  });

  it("opens the phone filter drawer, applies a staged change, and restores focus on Escape", async () => {
    const store = renderToolbar();
    const filtersButton = screen.getByRole("button", { name: "Filters" });

    fireEvent.click(filtersButton);
    await screen.findByRole("dialog", { name: "Filters" });
    await screen.findByRole("option", { name: "Laptops" });
    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(store.getState().filters.category).toBe("laptops");
    expect(screen.queryByRole("dialog", { name: "Filters" })).not.toBeInTheDocument();

    fireEvent.click(filtersButton);
    const reopened = await screen.findByRole("dialog", { name: "Filters" });
    fireEvent.keyDown(reopened, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Filters" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(filtersButton);
  });

  it("updates Redux search after the debounce and toggles only the view mode", () => {
    vi.useFakeTimers();
    const store = renderToolbar();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), {
      target: { value: "phone" },
    });
    act(() => vi.advanceTimersByTime(300));
    expect(store.getState().filters.search).toBe("phone");

    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));
    expect(store.getState().ui.viewMode).toBe("cards");
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: null,
      sort: null,
      page: 1,
    });
  });
});
