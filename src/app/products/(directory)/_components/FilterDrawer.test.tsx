import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { hydrateFromUrl, setSort } from "@/store/filters-slice";
import { API_ORIGIN, getRequestLog } from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";

import { FilterDrawer } from "./FilterDrawer";

function renderDrawer(onClose = vi.fn(), store = makeStore()) {
  const view = render(
    <Provider store={store}>
      <FilterDrawer onClose={onClose} />
    </Provider>,
  );
  return { store, onClose, unmount: view.unmount };
}

describe("FilterDrawer", () => {
  it("renders the dialog named Filters with expanded Category and Sort by sections", async () => {
    renderDrawer();
    const dialog = await screen.findByRole("dialog", { name: "Filters" });

    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close filters" })).toBeInTheDocument();
    const categoryHeader = screen.getByRole("button", { name: /Category/ });
    const sortHeader = screen.getByRole("button", { name: /Sort by/ });
    expect(categoryHeader).toHaveAttribute("aria-expanded", "true");
    expect(sortHeader).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Laptops" })).toBeInTheDocument();
  });

  it("stages category and sort changes locally with no Redux dispatch, URL, or API request", async () => {
    const { store } = renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });
    const dispatchSpy = vi.spyOn(store, "dispatch");
    const beforeLog = getRequestLog().length;
    const beforeFilters = store.getState().filters;

    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));

    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(store.getState().filters).toEqual(beforeFilters);
    expect(getRequestLog().length).toBe(beforeLog);
  });

  it("dispatches only setCategory on Apply when category changed, resetting page to 1", async () => {
    const store = makeStore();
    store.dispatch(hydrateFromUrl({ search: "phone", category: null, sort: null, page: 3 }));
    const onClose = vi.fn();
    renderDrawer(onClose, store);
    await screen.findByRole("option", { name: "Laptops" });
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "laptops",
      sort: null,
      page: 1,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dispatches only setSort on Apply when only sort changed, keeping the current page", async () => {
    const store = makeStore();
    store.dispatch(setSort(null));
    store.dispatch(hydrateFromUrl({ search: "", category: null, sort: null, page: 3 }));
    const onClose = vi.fn();
    renderDrawer(onClose, store);
    await screen.findByRole("option", { name: "Laptops" });
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("option", { name: "Price: high → low" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(store.getState().filters).toEqual({
      search: "",
      category: null,
      sort: "price_desc",
      page: 3,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dispatches both changed actions in one handler and closes on Apply", async () => {
    const store = makeStore();
    store.dispatch(hydrateFromUrl({ search: "", category: null, sort: null, page: 4 }));
    const onClose = vi.fn();
    renderDrawer(onClose, store);
    await screen.findByRole("option", { name: "Laptops" });
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(dispatchSpy).toHaveBeenCalledTimes(2);
    expect(store.getState().filters).toEqual({
      search: "",
      category: "laptops",
      sort: "price_asc",
      page: 1,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Apply with no dispatch when nothing changed", async () => {
    const { store, onClose } = renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("collapses and re-expands the accordion sections", async () => {
    renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });
    const categoryHeader = screen.getByRole("button", { name: /Category/ });

    fireEvent.click(categoryHeader);
    expect(categoryHeader).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();

    fireEvent.click(categoryHeader);
    expect(categoryHeader).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox", { name: "Categories" })).toBeInTheDocument();
  });

  it("filters category names locally inside the drawer search", async () => {
    renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });

    fireEvent.change(screen.getByRole("combobox", { name: "Search categories" }), {
      target: { value: "lap" },
    });

    expect(screen.getByRole("option", { name: "Laptops" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Beauty" })).not.toBeInTheDocument();
  });

  it("discards pending values and calls onClose on X, Escape, and backdrop", async () => {
    const first = renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });

    fireEvent.click(screen.getByRole("button", { name: "Close filters" }));
    expect(first.onClose).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });
    const dialog = screen.getByRole("dialog", { name: "Filters" });

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(second.onClose).toHaveBeenCalledTimes(1);
    second.unmount();

    const third = renderDrawer();
    await screen.findByRole("option", { name: "Laptops" });
    const backdropDialog = screen.getByRole("dialog", { name: "Filters" });

    fireEvent.click(backdropDialog);
    expect(third.onClose).toHaveBeenCalledTimes(1);
  });

  it("shows category error inside the drawer and Retry refetches categories only", async () => {
    let categoryRequests = 0;
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, () => {
        categoryRequests += 1;
        return HttpResponse.error();
      }),
    );
    renderDrawer();

    expect(await screen.findByText("Couldn't load categories")).toBeInTheDocument();
    await waitFor(() => {
      expect(categoryRequests).toBe(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(categoryRequests).toBe(2);
    });
    expect(screen.getByRole("option", { name: "Price: low → high" })).toBeInTheDocument();
  });

  it("stays open in the closing state until the slide-out animation ends", async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    const originalGetAnimations = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      "getAnimations",
    );
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    Object.defineProperty(HTMLDialogElement.prototype, "getAnimations", {
      configurable: true,
      writable: true,
      value: vi.fn(() => []),
    });
    try {
      const onClose = vi.fn();
      renderDrawer(onClose);
      await screen.findByRole("option", { name: "Laptops" });

      fireEvent.click(screen.getByRole("button", { name: "Close filters" }));

      const dialog = screen.getByRole("dialog", { name: "Filters" });
      expect(onClose).not.toHaveBeenCalled();
      expect(dialog).toHaveAttribute("data-drawer-state", "closing");

      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      if (originalMatchMedia) {
        Object.defineProperty(window, "matchMedia", originalMatchMedia);
      } else {
        delete (window as unknown as { matchMedia?: unknown }).matchMedia;
      }
      if (originalGetAnimations) {
        Object.defineProperty(HTMLDialogElement.prototype, "getAnimations", originalGetAnimations);
      } else {
        delete (HTMLDialogElement.prototype as unknown as { getAnimations?: unknown })
          .getAnimations;
      }
    }
  });

  it("closes immediately when reduced motion is preferred", async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });
    try {
      const onClose = vi.fn();
      renderDrawer(onClose);
      await screen.findByRole("option", { name: "Laptops" });

      fireEvent.click(screen.getByRole("button", { name: "Close filters" }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("dialog", { name: "Filters" })).toHaveAttribute(
        "data-drawer-state",
        "open",
      );
    } finally {
      if (originalMatchMedia) {
        Object.defineProperty(window, "matchMedia", originalMatchMedia);
      } else {
        delete (window as unknown as { matchMedia?: unknown }).matchMedia;
      }
    }
  });
});
