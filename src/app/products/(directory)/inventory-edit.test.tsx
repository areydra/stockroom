import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { productsApi } from "@/store/api/products-api";
import { selectSessionEdit } from "@/store/session-edits-slice";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  PRODUCT_BY_ID_PATH,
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

async function openEditFor(title: string) {
  const editButtons = await screen.findAllByRole("button", { name: `Edit ${title}` });
  const trigger = editButtons[0];
  if (!trigger) throw new Error(`Missing edit button for ${title}`);
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Edit product" });
  return { trigger, dialog };
}

async function openPreviewFor(title: string) {
  const previewButtons = await screen.findAllByRole("button", { name: `View ${title}` });
  const trigger = previewButtons[0];
  if (!trigger) throw new Error(`Missing preview button for ${title}`);
  fireEvent.click(trigger);
  return { trigger };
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
  it("keeps validation errors in step 1 and closes with Escape without a PUT", async () => {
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
    expect(getRequestLog().filter((entry) => entry.startsWith("PUT"))).toHaveLength(0);
  });

  it("rolls back a simulated edit failure and sends one PUT for rapid Retry clicks", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    let releasePatch: (() => void) | null = null;
    let patchBody: unknown = null;
    server.use(
      http.put(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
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
    expect(getRequestLog().filter((entry) => entry.startsWith("PUT"))).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    const retry = within(errorToast).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });

    await waitFor(() => expect(retry).toBeDisabled());
    await waitFor(() => {
      expect(getRequestRecords().filter((record) => record.method === "PUT")).toHaveLength(1);
    });
    expect(getRequestRecords().filter((record) => record.method === "PUT")).toHaveLength(1);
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
    expect(getRequestLog().filter((entry) => entry.startsWith("PUT"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBeforeSave);
    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
  });

  it("rolls back an HTTP 500 edit failure to the snapshot values", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.put(`${API_ORIGIN}/products/:id`, ({ request }) => {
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
    expect(getRequestLog().filter((entry) => entry.startsWith("PUT"))).toHaveLength(1);
    expect(store.getState().filters.page).toBe(1);
  });

  it("caches the first fresh server preview, avoids GET on reopen and leaves edit cache-prefilled", async () => {
    let previewCalls = 0;
    server.use(
      http.get(PRODUCT_BY_ID_PATH, ({ request }) => {
        recordRequest(request);
        previewCalls += 1;
        const id = Number(new URL(request.url).pathname.split("/").pop());
        const base = PRODUCT_FIXTURES.find((product) => product.id === id);
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({
          ...base,
          title: `Fresh Preview ${previewCalls}`,
          price: 44.5 + previewCalls,
          description: "Fresh preview description that is long enough for display.",
          stock: 17,
        });
      }),
    );
    renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";

    const { trigger } = await openPreviewFor(oldTitle);
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(await within(preview).findByText("Fresh Preview 1")).toBeInTheDocument();
    expect(within(preview).getByText("$45.50")).toBeInTheDocument();
    expect(within(preview).queryByText(oldTitle)).not.toBeInTheDocument();
    expect(
      within(preview).queryByRole("button", { name: "Edit basic information" }),
    ).not.toBeInTheDocument();
    expect(within(preview).queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);

    fireEvent.click(within(preview).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );
    expect(document.activeElement).toBe(trigger);

    await openPreviewFor(oldTitle);
    const secondPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(secondPreview).getByText("Fresh Preview 1")).toBeInTheDocument();
    expect(within(secondPreview).getByText("$45.50")).toBeInTheDocument();
    expect(within(secondPreview).queryByRole("status")).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);
    fireEvent.keyDown(secondPreview, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );

    await openEditFor(oldTitle);
    expect(screen.getByLabelText("Product title")).toHaveValue(oldTitle);
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);
  });

  it("patches cached preview detail on edit save so reopening shows updated data without GET", async () => {
    server.use(
      http.get(PRODUCT_BY_ID_PATH, ({ request }) => {
        recordRequest(request);
        const base = PRODUCT_FIXTURES[0];
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({
          ...base,
          title: "Cached Detail A",
          price: 33.5,
          description: "Cached detail description that is long enough for display.",
        });
      }),
    );
    const { store } = renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";

    await openPreviewFor(oldTitle);
    const firstPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(await within(firstPreview).findByText("Cached Detail A")).toBeInTheDocument();
    expect(within(firstPreview).getByText("$33.50")).toBeInTheDocument();
    fireEvent.click(within(firstPreview).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );

    await openEditFor(oldTitle);
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Edited Detail A" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.change(screen.getByLabelText("Base price"), { target: { value: "44.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Save changes");
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    vi.restoreAllMocks();
    await waitFor(() =>
      expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data?.title).toBe(
        "Edited Detail A",
      ),
    );
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);

    await openPreviewFor("Edited Detail A");
    const updatedPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(updatedPreview).getByText("Edited Detail A")).toBeInTheDocument();
    expect(within(updatedPreview).getByText("$44.50")).toBeInTheDocument();
    expect(within(updatedPreview).queryByRole("status")).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);
    expect(selectSessionEdit(store.getState(), 1)?.title).toBe("Edited Detail A");
    expect(getRequestRecords().filter((record) => record.method === "PUT")).toHaveLength(1);
  });

  it("rolls back and retries cached preview detail with the optimistic edit", async () => {
    server.use(
      http.get(PRODUCT_BY_ID_PATH, ({ request }) => {
        recordRequest(request);
        const base = PRODUCT_FIXTURES[0];
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({
          ...base,
          title: "Cached Detail Rollback",
          description: "Cached rollback description that is long enough for display.",
        });
      }),
    );
    const { store } = renderRoute();
    const oldTitle = "Essence Mascara Lash Princess";

    await openPreviewFor(oldTitle);
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(await within(preview).findByText("Cached Detail Rollback")).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );

    vi.spyOn(Math, "random").mockReturnValue(0.1);
    await openEditFor(oldTitle);
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Edited Rollback" },
    });
    await advanceToReviewAndSave();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't update product")).toBeInTheDocument();
    expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data?.title).toBe(
      "Cached Detail Rollback",
    );
    expect(selectSessionEdit(store.getState(), 1)).toBeNull();

    vi.mocked(Math.random).mockReturnValue(0.99);
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    vi.restoreAllMocks();
    await waitFor(() =>
      expect(productsApi.endpoints.getProduct.select(1)(store.getState()).data?.title).toBe(
        "Edited Rollback",
      ),
    );
    expect(selectSessionEdit(store.getState(), 1)?.title).toBe("Edited Rollback");

    await openPreviewFor("Edited Rollback");
    const retriedPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(retriedPreview).getByText("Edited Rollback")).toBeInTheDocument();
    expect(within(retriedPreview).queryByRole("status")).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);
  });

  it("fetches preview B when editing B created no detail cache entry", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(PRODUCT_BY_ID_PATH, async ({ request }) => {
        recordRequest(request);
        await gate;
        const base = PRODUCT_FIXTURES.find((product) => product.id === 2);
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({
          ...base,
          title: "Fetched Product B",
          description: "Fetched product B description that is long enough for display.",
        });
      }),
    );
    const { store } = renderRoute();
    const oldTitle = "Apple iPhone 15 Pro";

    await openEditFor(oldTitle);
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Edited Product B" },
    });
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    await advanceToReviewAndSave();
    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    vi.restoreAllMocks();

    expect(productsApi.endpoints.getProduct.select(2)(store.getState()).data).toBeUndefined();
    expect(selectSessionEdit(store.getState(), 2)?.title).toBe("Edited Product B");
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/2",
      ),
    ).toHaveLength(0);

    await openPreviewFor("Edited Product B");
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(preview).getByRole("status")).toHaveTextContent("Loading product preview...");
    await act(async () => {
      release();
      await Promise.resolve();
    });
    expect(await within(preview).findByText("Edited Product B")).toBeInTheDocument();
    expect(within(preview).queryByText("Fetched Product B")).not.toBeInTheDocument();
    expect(within(preview).queryByRole("status")).not.toBeInTheDocument();
    expect(productsApi.endpoints.getProduct.select(2)(store.getState()).data?.title).toBe(
      "Fetched Product B",
    );
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/2",
      ),
    ).toHaveLength(1);
    expect(getRequestRecords().filter((record) => record.method === "PUT")).toHaveLength(1);

    fireEvent.click(within(preview).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );

    await openPreviewFor("Edited Product B");
    const secondPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(secondPreview).getByText("Edited Product B")).toBeInTheDocument();
    expect(within(secondPreview).queryByText("Fetched Product B")).not.toBeInTheDocument();
    expect(within(secondPreview).queryByRole("status")).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/2",
      ),
    ).toHaveLength(1);
  });

  it("opens the preview immediately with a skeleton while the fresh product loads", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(PRODUCT_BY_ID_PATH, async ({ request }) => {
        recordRequest(request);
        await gate;
        const base = PRODUCT_FIXTURES[0];
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({
          ...base,
          title: "Delayed Preview",
          price: 77.5,
          description: "Delayed preview description that is long enough for display.",
        });
      }),
    );
    renderRoute();

    await openPreviewFor("Essence Mascara Lash Princess");
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(preview).getByRole("status")).toHaveTextContent("Loading product preview...");
    expect(preview.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(within(preview).queryByText("Essence Mascara Lash Princess")).not.toBeInTheDocument();
    expect(
      within(preview).queryByRole("heading", { name: "1 - Basic information" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      release();
      await Promise.resolve();
    });
    expect(await within(preview).findByText("Delayed Preview")).toBeInTheDocument();
    await waitFor(() => expect(within(preview).queryByRole("status")).not.toBeInTheDocument());
    expect(within(preview).getByText("$77.50")).toBeInTheDocument();
    expect(
      within(preview).getByRole("heading", { name: "1 - Basic information" }),
    ).toBeInTheDocument();
  });

  it("closes a loading preview without reopening when the late response arrives", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(PRODUCT_BY_ID_PATH, async ({ request }) => {
        recordRequest(request);
        await gate;
        const base = PRODUCT_FIXTURES[0];
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({ ...base, title: "Late Preview" });
      }),
    );
    renderRoute();

    const { trigger } = await openPreviewFor("Essence Mascara Lash Princess");
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(preview).getByRole("status")).toHaveTextContent("Loading product preview...");

    fireEvent.click(within(preview).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );
    expect(document.activeElement).toBe(trigger);

    await act(async () => {
      release();
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );
    expect(screen.queryByText("Late Preview")).not.toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(1);
  });

  it("shows a load error toast for a failed preview fetch and opens after Retry", async () => {
    let releaseError = () => {};
    const errorGate = new Promise<void>((resolve) => {
      releaseError = resolve;
    });
    let calls = 0;
    server.use(
      http.get(PRODUCT_BY_ID_PATH, async ({ request }) => {
        recordRequest(request);
        calls += 1;
        if (calls === 1) {
          await errorGate;
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        }
        const base = PRODUCT_FIXTURES[0];
        if (!base) return HttpResponse.json({ message: "missing" }, { status: 404 });
        return HttpResponse.json({ ...base, title: "Preview Recovered" });
      }),
    );
    renderRoute();

    await openPreviewFor("Essence Mascara Lash Princess");
    const loadingPreview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(loadingPreview).getByRole("status")).toHaveTextContent(
      "Loading product preview...",
    );

    await act(async () => {
      releaseError();
      await Promise.resolve();
    });
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load product")).toBeInTheDocument();
    expect(within(alert).getByText("Check your connection and try again.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );

    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    const preview = await screen.findByRole("dialog", { name: "Product preview" });
    expect(await within(preview).findByText("Preview Recovered")).toBeInTheDocument();
    expect(
      getRequestRecords().filter(
        (record) => record.method === "GET" && record.pathname === "/products/1",
      ),
    ).toHaveLength(2);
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
    expect(getRequestLog().filter((entry) => entry.startsWith("PUT"))).toHaveLength(1);
  });
});
