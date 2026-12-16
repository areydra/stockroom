import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { hydrateFromUrl, setSort } from "@/store/filters-slice";

import { SortSelect } from "./SortSelect";

function renderSort(store = makeStore()) {
  const view = render(
    <Provider store={store}>
      <SortSelect />
    </Provider>,
  );
  return { store, ...view };
}

describe("SortSelect", () => {
  it("renders the Default trigger and expands the six-option Sort by listbox", () => {
    renderSort();
    const trigger = screen.getByRole("button", { name: "Default" });

    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Sort by" });
    expect(listbox).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Default",
      "Price: low → high",
      "Price: high → low",
      "Name: A → Z",
      "Name: Z → A",
      "Rating: high → low",
    ]);
    expect(screen.getByRole("option", { name: "Default" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("dispatches setSort for a different option, keeps the page, and closes the menu", () => {
    const store = makeStore();
    store.dispatch(hydrateFromUrl({ search: "phone", category: "laptops", sort: null, page: 3 }));
    const dispatchSpy = vi.spyOn(store, "dispatch");
    renderSort(store);

    fireEvent.click(screen.getByRole("button", { name: "Default" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));

    expect(dispatchSpy).toHaveBeenCalledWith(setSort("price_asc"));
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "laptops",
      sort: "price_asc",
      page: 3,
    });
    expect(screen.queryByRole("listbox", { name: "Sort by" })).not.toBeInTheDocument();
  });

  it("closes with no dispatch when the current option is chosen again", () => {
    const store = makeStore();
    store.dispatch(setSort("price_desc"));
    renderSort(store);
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("button", { name: "Price: high → low" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: high → low" }));

    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox", { name: "Sort by" })).not.toBeInTheDocument();
  });

  it("supports ArrowDown and Enter, closes on Escape, and restores trigger focus", () => {
    const store = makeStore();
    renderSort(store);
    const trigger = screen.getByRole("button", { name: "Default" });

    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Enter" });

    expect(store.getState().filters.sort).toBe("price_asc");
    expect(screen.queryByRole("listbox", { name: "Sort by" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox", { name: "Sort by" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes when clicking outside the menu", () => {
    renderSort();
    fireEvent.click(screen.getByRole("button", { name: "Default" }));
    expect(screen.getByRole("listbox", { name: "Sort by" })).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listbox", { name: "Sort by" })).not.toBeInTheDocument();
  });
});
