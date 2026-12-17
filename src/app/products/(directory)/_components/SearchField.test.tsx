import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { clearFilters, hydrateFromUrl, setPage, setSearch } from "@/store/filters-slice";

import { SearchField } from "./SearchField";

function renderField(store = makeStore()) {
  render(
    <Provider store={store}>
      <SearchField />
    </Provider>,
  );
  return store;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("SearchField", () => {
  it("renders the searchbox with label, placeholder and no clear button while empty", () => {
    renderField();

    const input = screen.getByRole("searchbox", { name: "Search products" });
    expect(input).toHaveAttribute("placeholder", "Search products…");
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
  });

  it("waits 300 ms before dispatching the trimmed search and resets the page", () => {
    vi.useFakeTimers();
    const store = makeStore();
    renderField(store);
    const input = screen.getByRole("searchbox", { name: "Search products" });

    fireEvent.change(input, { target: { value: "  phone  " } });
    expect(store.getState().filters.search).toBe("");

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(store.getState().filters.search).toBe("");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(store.getState().filters.search).toBe("phone");
    expect(store.getState().filters.page).toBe(1);
  });

  it("debounces rapid typing to the final value only", () => {
    vi.useFakeTimers();
    const store = makeStore();
    renderField(store);
    const input = screen.getByRole("searchbox", { name: "Search products" });

    fireEvent.change(input, { target: { value: "p" } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(input, { target: { value: "ph" } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(input, { target: { value: "phone" } });
    act(() => vi.advanceTimersByTime(299));
    expect(store.getState().filters.search).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().filters.search).toBe("phone");
  });

  it("does not dispatch when the trimmed draft equals the committed search", () => {
    vi.useFakeTimers();
    const store = makeStore();
    store.dispatch(setSearch("phone"));
    renderField(store);
    const before = store.getState();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), {
      target: { value: " phone " },
    });
    act(() => vi.advanceTimersByTime(300));
    expect(store.getState()).toBe(before);
  });

  it("clears immediately, cancels the pending timer and resets the page", () => {
    vi.useFakeTimers();
    const store = makeStore();
    store.dispatch(setSearch("phone"));
    store.dispatch(setPage(3));
    renderField(store);

    const input = screen.getByRole("searchbox", { name: "Search products" });
    expect(input).toHaveValue("phone");

    fireEvent.change(input, { target: { value: "phones" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(store.getState().filters.search).toBe("");
    expect(store.getState().filters.page).toBe(1);
    expect(input).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(300));
    expect(store.getState().filters.search).toBe("");
  });

  it("syncs the input when the Redux search changes externally", () => {
    const store = makeStore();
    renderField(store);
    const input = screen.getByRole("searchbox", { name: "Search products" });

    act(() => {
      store.dispatch(hydrateFromUrl({ search: "tablet", category: null, sort: null, page: 2 }));
    });
    expect(input).toHaveValue("tablet");

    act(() => {
      store.dispatch(clearFilters());
    });
    expect(input).toHaveValue("");
  });
});
