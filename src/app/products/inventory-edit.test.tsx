import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { productsApi } from "@/store/api/products-api";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import ProductsPage from "./(directory)/page";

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

async function openEditFor(title: string) {
  const editButtons = await screen.findAllByRole("button", { name: `Edit ${title}` });
  const trigger = editButtons[0];
  if (!trigger) throw new Error(`Missing edit button for ${title}`);
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Edit product" });
  return { trigger, dialog };
}

async function advanceToReviewAndSave() {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  await screen.findByText("Save changes");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

beforeEach(() => {
  nav.search = "page=1";
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("products route integration: edit flows", () => {
  it("keeps validation errors in step 1 and closes with Escape without a PATCH", async () => {
    const { store } = renderRoute();
    const { trigger, dialog } = await openEditFor("Essence Mascara Lash Princess");

    const title = screen.getByLabelText("Product title");
    fireEvent.change(title, { target: { value: "Al" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText(/step 1 of 4/)).toBeInTheDocument();
    expect(document.activeElement).toBe(title);
    expect(store.getState().api.mutations).toEqual({});

    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Edit product" })).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(trigger);
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(0);
  });

  it("rolls back a simulated edit failure and sends one PATCH for rapid Retry clicks", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    let releasePatch: (() => void) | null = null;
    let patchBody: unknown = null;
    server.use(
      http.patch(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
        patchBody = await request.json();
        recordRequest(request, patchBody);
        await new Promise<void>((resolve) => {
          releasePatch = resolve;
        });
        return HttpResponse.json({
          id: Number(params.id),
          title: "Essence Retry Title",
          price: 9.99,
        });
      }),
    );
    const { store } = renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";
    await openEditFor(oldTitle);
    const getsBeforeSave = getRequestLog().filter((entry) => entry.startsWith("GET")).length;
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Essence Retry Title" },
    });
    await advanceToReviewAndSave();

    const errorToast = await screen.findByRole("alert");
    expect(within(errorToast).getByText("Couldn't update product")).toBeInTheDocument();
    expect(within(errorToast).getByText("Rolled back to the previous values.")).toBeInTheDocument();
    expect(screen.getAllByText(oldTitle).length).toBeGreaterThan(0);
    expect(screen.queryByText("Essence Retry Title")).not.toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    const retry = within(errorToast).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });

    await waitFor(() => expect(retry).toBeDisabled());
    await waitFor(() => {
      expect(getRequestRecords().filter((record) => record.method === "PATCH")).toHaveLength(1);
    });
    expect(getRequestRecords().filter((record) => record.method === "PATCH")).toHaveLength(1);
    expect(patchBody).toMatchObject({
      title: "Essence Retry Title",
      brand: "Essence",
      category: "beauty",
      description: PRODUCT_FIXTURES[0]?.description,
      price: 9.99,
      stock: 5,
      discountPercentage: 7.17,
      variations: [],
      weight: 2,
      requiresSpecialHandling: false,
    });
    expect(patchBody).not.toHaveProperty("specialShippingNotes");

    await waitFor(() => expect(releasePatch).not.toBeNull());
    act(() => releasePatch?.());

    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    expect(await screen.findByText("Essence Retry Title - $9.99")).toBeInTheDocument();
    expect(screen.getAllByText("Essence Retry Title").length).toBeGreaterThan(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBeforeSave);
    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
  });

  it("rolls back an HTTP 500 edit failure to the snapshot values", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.patch(`${API_ORIGIN}/products/:id`, ({ request }) => {
        recordRequest(request);
        return HttpResponse.json({ message: "boom" }, { status: 500 });
      }),
    );
    const { store } = renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";
    await openEditFor(oldTitle);
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Essence HTTP Failure" },
    });
    await advanceToReviewAndSave();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't update product")).toBeInTheDocument();
    expect(screen.getAllByText(oldTitle).length).toBeGreaterThan(0);
    expect(screen.queryByText("Essence HTTP Failure")).not.toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(1);
    expect(store.getState().filters.page).toBe(1);
  });

  it("removes an edited product from the active category cache and decrements its total", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    nav.search = "category=beauty&page=1";
    const { store } = renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";
    const args = { slug: "beauty", limit: 12 as const, skip: 0 };
    await openEditFor(oldTitle);
    const dialog = screen.getByRole("dialog", { name: "Edit product" });
    const before = productsApi.endpoints.getProductsByCategory.select(args)(store.getState()).data;
    expect(before?.products.some((product) => product.title === oldTitle)).toBe(true);

    fireEvent.click(within(dialog).getByLabelText("Category"));
    fireEvent.click(await screen.findByRole("option", { name: "Smartphones" }));
    await advanceToReviewAndSave();

    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    await waitFor(() => {
      const after = productsApi.endpoints.getProductsByCategory.select(args)(store.getState()).data;
      expect(after?.products.some((product) => product.title === oldTitle)).toBe(false);
      expect(after?.total).toBe((before?.total ?? 0) - 1);
    });
    expect(screen.queryByText(oldTitle)).not.toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(1);
  });
});
