import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeStore, type AppStore } from "@/store";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import { getRequestLog } from "@/testing/msw/handlers";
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

function renderDirectory(store: AppStore = makeStore()) {
  render(
    <Provider store={store}>
      <ProductsDirectory />
    </Provider>,
  );
  return store;
}

function desktopPagination(): HTMLElement {
  const navElement = screen.getByRole("navigation", { name: "Pagination" });
  return navElement.querySelector('[data-slot="pagination-desktop"]') as HTMLElement;
}

async function waitForLoadedTable(rowCount: number): Promise<HTMLElement> {
  await waitFor(() => {
    expect(
      screen
        .queryAllByRole("table")
        .some((table) => within(table).queryAllByRole("row").length === rowCount),
    ).toBe(true);
  });
  const matches = screen
    .queryAllByRole("table")
    .filter((table) => within(table).queryAllByRole("row").length === rowCount);
  const match = matches[0];
  if (match === undefined) {
    throw new Error(`No table with ${rowCount} accessible rows`);
  }
  return match;
}

beforeEach(() => {
  nav.search = "page=1";
  nav.push.mockReset();
  nav.replace.mockReset();
});

describe("ProductsDirectory read path", () => {
  it("shows twelve skeletons then the first table page and requests the default list once", async () => {
    const store = renderDirectory();

    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
    const busy = screen.getByRole("main").querySelector('[aria-busy="true"]');
    expect(busy).not.toBeNull();

    const table = await waitForLoadedTable(13);
    expect(within(table).getByText("Essence Mascara Lash Princess")).toBeInTheDocument();
    expect(within(table).getByText("$9.99")).toBeInTheDocument();
    expect(within(table).getByText("$1,199.00")).toBeInTheDocument();
    expect(within(table).getAllByText("Low stock").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("In stock").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("Out of stock").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("Beauty").length).toBeGreaterThan(0);
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();

    const d = within(desktopPagination());
    expect(d.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeEnabled();

    const log = getRequestLog();
    expect(log.filter((entry) => entry.includes("/products/categories"))).toHaveLength(1);
    expect(log.filter((entry) => entry === "GET /products?limit=12&skip=0")).toHaveLength(1);
    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
  });

  it("renders thumbnail images, monogram fallbacks, phone rows and the card grid", async () => {
    renderDirectory();
    const table = await waitForLoadedTable(13);

    const img = table.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(within(table).getByText("PT")).toBeInTheDocument();

    const phoneList = screen.getByRole("list", { name: "Products" });
    expect(within(phoneList).getAllByRole("listitem")).toHaveLength(12);
    expect(within(phoneList).getByText("Beauty · SKU-BE-0001")).toBeInTheDocument();
    expect(phoneList.className).toContain("md:hidden");

    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));
    const grids = screen.getAllByRole("list", { name: "Products" });
    expect(grids).toHaveLength(1);
    const grid = grids[0] as HTMLElement;
    expect(within(grid).getAllByRole("listitem")).toHaveLength(12);
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("md:grid-cols-2");
    expect(grid.className).toContain("lg:grid-cols-3");
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("shows the Error state with Retry and recovers without changing filters or URL", async () => {
    server.use(
      http.get(
        "https://dummyjson.com/products",
        () => HttpResponse.json({ message: "boom" }, { status: 500 }),
        {
          once: true,
        },
      ),
    );
    const store = renderDirectory();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load products")).toBeInTheDocument();
    expect(within(alert).getByText("Check your connection and try again.")).toBeInTheDocument();
    expect(screen.queryByText("No products match")).toBeNull();
    expect(within(desktopPagination()).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
    expect(nav.replace).not.toHaveBeenCalled();

    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    const table = await waitForLoadedTable(13);
    expect(within(table).getByText("Essence Mascara Lash Princess")).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("shows the empty state and clears filters back to /products?page=1", async () => {
    nav.search = "search=zzzz&page=1";
    const store = renderDirectory();

    await screen.findByRole("heading", { name: "No products match" });
    expect(
      screen.getByText("Try a different search, or clear the filters to see all products."),
    ).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search products" })).toHaveValue("zzzz");
    expect(screen.getByText("0–0 of 0")).toBeInTheDocument();
    const d = within(desktopPagination());
    expect(d.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(getRequestLog()).toContain("GET /products/search?q=zzzz&limit=12&skip=0");

    const clearButton = screen.getByRole("button", { name: "Clear filters" });
    fireEvent.click(clearButton);

    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(screen.getByRole("searchbox", { name: "Search products" })).toHaveValue("");
    await waitForLoadedTable(13);
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
  });

  it("clamps a deep-linked out-of-range page with clampPage and a replace", async () => {
    nav.search = "page=99";
    const store = renderDirectory();

    await waitFor(() => expect(store.getState().filters.page).toBe(17));
    await waitForLoadedTable(3);
    expect(screen.getByText("193–194 of 194")).toBeInTheDocument();
    expect(nav.replace).toHaveBeenCalledWith("/products?page=17", { scroll: false });
    expect(getRequestLog()).toContain("GET /products?limit=12&skip=1176");
    expect(getRequestLog()).toContain("GET /products?limit=12&skip=192");
  });

  it("uses server pagination for search-only and client filtering for search+category", async () => {
    nav.search = "search=phone&page=1";
    const store = renderDirectory();
    await waitForLoadedTable(5);
    expect(getRequestLog()).toContain("GET /products/search?q=phone&limit=12&skip=0");
    expect(screen.getByText("1–4 of 4")).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
    expect(store.getState().filters.page).toBe(1);
  });

  it("uses the client stage for search+category with limit=0 and no sortBy", async () => {
    nav.search = "search=phone&category=mobile-accessories&page=1";
    renderDirectory();
    const table = await waitForLoadedTable(4);
    expect(getRequestLog()).toContain("GET /products/search?q=phone&limit=0");
    expect(getRequestLog().some((entry) => entry.includes("sortBy"))).toBe(false);
    expect(screen.getByText("1–3 of 3")).toBeInTheDocument();
    expect(within(table).queryByText("Apple iPhone 15 Pro")).toBeNull();
    expect(within(table).getByText("Phone Tripod Stand")).toBeInTheDocument();
    expect(within(table).getByText("Wireless Phone Charger")).toBeInTheDocument();
  });

  it("uses the client stage for category+sort with limit=0 and sorts descending by price", async () => {
    nav.search = "category=smartphones&sort=price_desc&page=1";
    renderDirectory();
    const table = await waitForLoadedTable(10);
    expect(getRequestLog()).toContain("GET /products/category/smartphones?limit=0");
    expect(getRequestLog().some((entry) => entry.includes("sortBy"))).toBe(false);
    expect(screen.getByText("1–9 of 9")).toBeInTheDocument();

    const expected = PRODUCT_FIXTURES.filter((product) => product.category === "smartphones")
      .sort((a, b) => b.price - a.price || a.id - b.id)
      .map((product) => product.title);
    const rendered = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent ?? "");
    expect(rendered[0]).toContain(expected[0]);
  });

  it("paginates with Next: pushes the canonical URL, fetches skip=12 and keeps categories cached", async () => {
    const store = renderDirectory();
    await waitForLoadedTable(13);

    fireEvent.click(within(desktopPagination()).getByRole("button", { name: "Next page" }));

    expect(store.getState().filters.page).toBe(2);
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?page=2", { scroll: false });
    await screen.findByText("13–24 of 194");
    expect(getRequestLog()).toContain("GET /products?limit=12&skip=12");
    expect(getRequestLog().filter((entry) => entry.includes("/products/categories"))).toHaveLength(
      1,
    );
  });
});
