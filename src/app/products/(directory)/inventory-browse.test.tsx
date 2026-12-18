import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import ProductsPage from "./page";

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

function renderRoute() {
  return renderWithStore(<ProductsPage />);
}

function productRequests() {
  return getRequestRecords().filter(
    (record) =>
      record.method === "GET" &&
      (record.pathname === "/products" ||
        record.pathname === "/products/search" ||
        record.pathname.startsWith("/products/category/")),
  );
}

beforeEach(() => {
  nav.search = "page=1";
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("products route integration: browse flows", () => {
  it("hydrates all four URL parameters, restores controls and sends one hydrated request", async () => {
    nav.search = "search=phone&category=mobile-accessories&sort=price_asc&page=1";
    const { store } = renderRoute();

    expect(await screen.findByText("1–3 of 3")).toBeInTheDocument();
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "mobile-accessories",
      sort: "price_asc",
      page: 1,
    });
    expect(screen.getByRole("searchbox", { name: "Search products" })).toHaveValue("phone");
    expect(screen.getByRole("button", { name: "Mobile Accessories" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Price: low → high" })).toBeInTheDocument();
    expect(screen.queryByText("Apple iPhone 15 Pro")).not.toBeInTheDocument();
    expect(screen.getAllByText("Phone Tripod Stand").length).toBeGreaterThan(0);

    const requests = productRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toBe("/products/search");
    expect(requests[0]?.search).toBe("?q=phone&limit=0");
    expect(requests[0]?.search).not.toContain("sortBy");
    expect(requests[0]?.search).not.toContain("order=");
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("debounces typing before touching Redux, URL or requests, then clears immediately", async () => {
    const view = renderRoute();
    const { store } = view;
    await screen.findByText("1–12 of 194");
    nav.push.mockClear();
    nav.replace.mockClear();
    const recordsBefore = getRequestRecords().length;
    const input = screen.getByRole("searchbox", { name: "Search products" });

    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: "p" } });
    fireEvent.change(input, { target: { value: "phone" } });
    expect(store.getState().filters.search).toBe("");
    expect(nav.push).not.toHaveBeenCalled();
    expect(getRequestRecords()).toHaveLength(recordsBefore);

    act(() => vi.advanceTimersByTime(299));
    expect(store.getState().filters.search).toBe("");
    expect(getRequestRecords()).toHaveLength(recordsBefore);

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().filters).toMatchObject({ search: "phone", page: 1 });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?search=phone&page=1", { scroll: false });

    vi.useRealTimers();
    await waitFor(() => {
      const searches = getRequestRecords().filter(
        (record) => record.pathname === "/products/search",
      );
      expect(searches).toHaveLength(1);
      expect(searches[0]?.search).toBe("?q=phone&limit=12&skip=0");
    });

    nav.search = "search=phone&page=1";
    view.rerender(<ProductsPage />);
    nav.push.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: null,
      sort: null,
      page: 1,
    });
    expect(input).toHaveValue("");
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false });
  });

  it("sends client datasets with limit=0 for search+sort and search+category+sort", async () => {
    nav.search = "search=phone&sort=price_asc&page=1";
    const first = renderRoute();
    await screen.findByText("1–4 of 4");
    const firstRequests = productRequests();
    expect(firstRequests).toHaveLength(1);
    expect(firstRequests[0]?.pathname).toBe("/products/search");
    expect(firstRequests[0]?.search).toBe("?q=phone&limit=0");
    expect(getRequestLog().some((entry) => entry.includes("sortBy"))).toBe(false);
    first.unmount();

    nav.search = "search=phone&category=mobile-accessories&sort=price_desc&page=1";
    renderRoute();
    expect(await screen.findByText("1–3 of 3")).toBeInTheDocument();
    const records = productRequests();
    expect(records).toHaveLength(2);
    expect(records[1]?.pathname).toBe("/products/search");
    expect(records[1]?.search).toBe("?q=phone&limit=0");
    expect(getRequestLog().some((entry) => entry.includes("sortBy"))).toBe(false);
  });

  it("fetches categories once and offers the five Womens categories when searching we", async () => {
    const { store } = renderRoute();
    await screen.findByText("1–12 of 194");

    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    await screen.findByRole("option", { name: "Laptops" });
    fireEvent.change(screen.getByRole("combobox", { name: "Search categories" }), {
      target: { value: "we" },
    });

    const optionNames = screen.getAllByRole("option").map((option) => option.textContent);
    expect(optionNames).toEqual([
      "All categories",
      "Womens Bags",
      "Womens Dresses",
      "Womens Jewellery",
      "Womens Shoes",
      "Womens Watches",
    ]);

    nav.push.mockClear();
    fireEvent.click(screen.getByRole("option", { name: "Womens Watches" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: "womens-watches",
      sort: null,
      page: 1,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?category=womens-watches&page=1", {
      scroll: false,
    });
    await waitFor(() =>
      expect(getRequestLog()).toContain("GET /products/category/womens-watches?limit=12&skip=0"),
    );
    expect(getRequestLog().filter((entry) => entry.includes("/products/categories"))).toHaveLength(
      1,
    );
  });

  it("keeps the page when sorting, sends sort args, and removes sort on Default", async () => {
    nav.search = "page=2";
    const view = renderRoute();
    const { store } = view;
    await screen.findByText("13–24 of 194");
    nav.push.mockClear();
    nav.replace.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Default" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: high → low" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: null,
      sort: "price_desc",
      page: 2,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?sort=price_desc&page=2", { scroll: false });
    await waitFor(() =>
      expect(getRequestLog()).toContain("GET /products?limit=12&skip=12&sortBy=price&order=desc"),
    );

    nav.search = "sort=price_desc&page=2";
    view.rerender(<ProductsPage />);
    nav.push.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Price: high → low" }));
    fireEvent.click(screen.getByRole("option", { name: "Default" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: null,
      sort: null,
      page: 2,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=2", { scroll: false });
    await waitFor(() => expect(getRequestLog()).toContain("GET /products?limit=12&skip=12"));
  });

  it("stages drawer changes without side effects and applies once", async () => {
    const { store } = renderRoute();
    await screen.findByText("1–12 of 194");
    nav.push.mockClear();
    nav.replace.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    await screen.findByRole("dialog", { name: "Filters" });
    await screen.findByRole("option", { name: "Laptops" });
    const recordsBefore = getRequestRecords().length;

    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: null,
      sort: null,
      page: 1,
    });
    expect(nav.push).not.toHaveBeenCalled();
    expect(getRequestRecords()).toHaveLength(recordsBefore);

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(store.getState().filters).toEqual({
      search: "",
      category: "laptops",
      sort: "price_asc",
      page: 1,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?category=laptops&sort=price_asc&page=1", {
      scroll: false,
    });
    await waitFor(() => {
      const categoryRequests = getRequestRecords().filter(
        (record) => record.pathname === "/products/category/laptops",
      );
      expect(categoryRequests).toHaveLength(1);
      expect(categoryRequests[0]?.search).toBe("?limit=0");
    });
  });

  it("hydrates Redux when Back/Forward changes the URL without writing the URL again", async () => {
    const view = renderRoute();
    await screen.findByText("1–12 of 194");
    nav.push.mockClear();
    nav.replace.mockClear();

    nav.search = "category=laptops&page=1";
    view.rerender(<ProductsPage />);
    await waitFor(() =>
      expect(view.store.getState().filters).toEqual({
        search: "",
        category: "laptops",
        sort: null,
        page: 1,
      }),
    );
    expect(await screen.findByText(/^1–12 of/, {}, { timeout: 10000 })).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();

    nav.search = "page=2";
    view.rerender(<ProductsPage />);
    await waitFor(() =>
      expect(view.store.getState().filters).toEqual({
        search: "",
        category: null,
        sort: null,
        page: 2,
      }),
    );
    await screen.findByText("13–24 of 194", {}, { timeout: 10000 });
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  }, 15000);

  it("keeps a failed search URL intact and retries the same query", async () => {
    nav.search = "search=phone&page=1";
    server.use(
      http.get(
        `${API_ORIGIN}/products/search`,
        ({ request }) => {
          recordRequest(request);
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        },
        { once: true },
      ),
    );
    const { store } = renderRoute();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load products")).toBeInTheDocument();
    expect(store.getState().filters).toEqual({
      search: "phone",
      category: null,
      sort: null,
      page: 1,
    });
    expect(screen.getByRole("searchbox", { name: "Search products" })).toHaveValue("phone");
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();

    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("1–4 of 4")).toBeInTheDocument();
    expect(
      getRequestRecords().filter((record) => record.pathname === "/products/search"),
    ).toHaveLength(2);
  });

  it("keeps view mode UI-only and strips review PII from Redux and the DOM", async () => {
    const { store } = renderRoute();
    await screen.findByText("1–12 of 194");

    expect(Object.keys(store.getState()).sort()).toEqual([
      "api",
      "draft",
      "filters",
      "sessionEdits",
      "ui",
    ]);
    expect(Object.keys(store.getState().filters).sort()).toEqual([
      "category",
      "page",
      "search",
      "sort",
    ]);
    expect(Object.keys(store.getState().ui)).toEqual(["viewMode"]);

    const stateJson = JSON.stringify(store.getState());
    for (const forbidden of ["reviews", "reviewerEmail", "reviewerName", "Alice Reviewer"]) {
      expect(stateJson).not.toContain(forbidden);
      expect(document.body.innerHTML).not.toContain(forbidden);
    }

    const recordsBefore = getRequestRecords().length;
    const apiBefore = store.getState().api;
    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));
    expect(store.getState().ui.viewMode).toBe("cards");
    expect(getRequestRecords()).toHaveLength(recordsBefore);
    expect(store.getState().api).toBe(apiBefore);
    expect(nav.push).not.toHaveBeenCalled();
  });
});
