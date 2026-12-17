import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { hydrateFromUrl, setCategory } from "@/store/filters-slice";
import { CATEGORY_FIXTURES } from "@/testing/fixtures/categories";
import { API_ORIGIN, getRequestLog } from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";

import { CategorySelect } from "./CategorySelect";

function renderCategory(store = makeStore()) {
  const view = render(
    <Provider store={store}>
      <CategorySelect />
    </Provider>,
  );
  return { store, ...view };
}

describe("CategorySelect", () => {
  it("renders the All categories trigger and opens a searchable Categories listbox", async () => {
    renderCategory();
    const trigger = screen.getByRole("button", { name: "All categories" });

    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);

    expect(screen.getByRole("button", { name: "All categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("combobox", { name: "Search categories" })).toHaveAttribute(
      "placeholder",
      "Search categories…",
    );
    await waitFor(() => {
      expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
    });
    expect(screen.getByRole("listbox", { name: "Categories" })).toBeInTheDocument();
    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveTextContent("All categories");
    expect(options[1]).toHaveTextContent("Beauty");
    expect(screen.getByRole("option", { name: "Laptops" })).toBeInTheDocument();
    expect(options[options.length - 1]).toHaveTextContent("Womens Watches");
  });

  it("filters category names locally from the search combobox", async () => {
    renderCategory();
    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    await screen.findByRole("option", { name: "Laptops" });

    fireEvent.change(screen.getByRole("combobox", { name: "Search categories" }), {
      target: { value: "lap" },
    });

    expect(screen.getByRole("option", { name: "All categories" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Laptops" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Beauty" })).not.toBeInTheDocument();
  });

  it("marks the selected option, and choosing it again closes with no dispatch", async () => {
    const store = makeStore();
    store.dispatch(setCategory("laptops"));
    renderCategory(store);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Laptops" })).toBeInTheDocument();
    });
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("button", { name: "Laptops" }));
    await screen.findByRole("option", { name: "Laptops" });
    expect(screen.getByRole("option", { name: "Laptops" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();
  });

  it("choosing a different category dispatches setCategory, resets page to 1, preserves search/sort, and closes", async () => {
    const store = makeStore();
    store.dispatch(
      hydrateFromUrl({ search: "phone", category: null, sort: "price_desc", page: 3 }),
    );
    renderCategory(store);
    const dispatchSpy = vi.spyOn(store, "dispatch");

    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    fireEvent.click(await screen.findByRole("option", { name: "Laptops" }));

    expect(dispatchSpy).toHaveBeenCalledWith(setCategory("laptops"));
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "laptops",
      sort: "price_desc",
      page: 1,
    });
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();
  });

  it("supports keyboard ArrowDown/Enter selection and Escape focus restore", async () => {
    const store = makeStore();
    renderCategory(store);
    const trigger = screen.getByRole("button", { name: "All categories" });
    trigger.focus();
    fireEvent.click(trigger);
    const combobox = screen.getByRole("combobox", { name: "Search categories" });
    await screen.findByRole("option", { name: "Beauty" });

    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "Enter" });

    expect(store.getState().filters.category).toBe("beauty");
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    await screen.findByRole("option", { name: "Laptops" });
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Search categories" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes when clicking outside the menu", async () => {
    renderCategory();
    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    await screen.findByRole("option", { name: "Beauty" });

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listbox", { name: "Categories" })).not.toBeInTheDocument();
  });

  it("shows three skeleton rows while categories load", async () => {
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, async () => {
        await delay(50);
        return HttpResponse.json(CATEGORY_FIXTURES);
      }),
    );
    const { container } = renderCategory();
    fireEvent.click(screen.getByRole("button", { name: "All categories" }));

    expect(container.querySelectorAll('[data-slot="category-skeleton"]')).toHaveLength(3);
    await screen.findByRole("option", { name: "Beauty" });
  });

  it("shows the inline category error and refetches categories only on Retry", async () => {
    let categoryRequests = 0;
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, () => {
        categoryRequests += 1;
        return HttpResponse.error();
      }),
    );
    renderCategory();

    expect(await screen.findByText("Couldn't load categories")).toBeInTheDocument();
    await waitFor(() => {
      expect(categoryRequests).toBe(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(categoryRequests).toBe(2);
    });
    expect(getRequestLog().some((entry) => entry.includes("/products/categories"))).toBe(false);
  });

  it("shows a title-cased fallback label for a slug while categories are unavailable", async () => {
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, async () => {
        await delay(50);
        return HttpResponse.error();
      }),
    );
    const store = makeStore();
    store.dispatch(setCategory("surf-boards"));
    renderCategory(store);

    expect(screen.getByRole("button", { name: "Surf Boards" })).toBeInTheDocument();
  });
});
