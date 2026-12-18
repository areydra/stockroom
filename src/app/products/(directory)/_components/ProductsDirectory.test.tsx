import { StrictMode } from "react";

import { act, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES, toProductRequest } from "@/lib/product-wizard-defaults";
import { buildCreatedProduct } from "@/lib/session-product";
import { makeStore } from "@/store";
import { patchProductCreate } from "@/store/api/cache-patch";
import { productsApi } from "@/store/api/products-api";
import { queueCreate, saveDraft } from "@/store/product-draft-slice";
import type { ProductDraft } from "@/store/product-draft-slice";
import { PRODUCT_FIXTURES } from "@/testing/fixtures/products";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";

import { ProductsDirectory } from "./ProductsDirectory";

configure({ asyncUtilTimeout: 5000 });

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

const CREATE_VALUES = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Fresh Studio Lamp",
  brand: "Nova",
  category: "laptops",
  description: "A bright lamp for the studio desk.",
  price: "49.99",
  stock: "8",
  discount: "0",
  weight: "1",
  width: "20",
  height: "12",
  depth: "8",
};

const CREATE_IDENTITY = { id: -51, sku: "LAP-NOV-FRE-051" };
const PENDING_CREATE_MAX_AGE_MS = 5000;

function makePendingCreate(queuedAt: number = Date.now()) {
  return {
    product: buildCreatedProduct(CREATE_VALUES, CREATE_IDENTITY),
    request: toProductRequest(CREATE_VALUES),
    queuedAt,
  };
}

function makeDraft(): ProductDraft {
  return {
    schemaVersion: 1,
    values: { ...CREATE_VALUES, variations: [] },
    currentStep: 4,
    savedAt: "2026-12-17T00:00:00.000Z",
  };
}

function seedDraft(store: ReturnType<typeof makeStore>): ProductDraft {
  const draft = makeDraft();
  store.dispatch(saveDraft(draft));
  writeProductDraft(draft);
  return draft;
}

async function preloadDirectory(store: ReturnType<typeof makeStore>): Promise<void> {
  await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
  await store.dispatch(productsApi.endpoints.getCategories.initiate());
}

function editButtonFor(title: string): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: `Edit ${title}` });
  const button = buttons[0];
  if (!button) throw new Error("Expected an edit button");
  return button;
}

function deleteButtonFor(title: string): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: `Delete ${title}` });
  const button = buttons[0];
  if (!button) throw new Error("Expected a delete button");
  return button;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  nav.search = "page=1";
  nav.pathname = "/products";
  nav.push.mockReset();
  nav.replace.mockReset();
});

describe("ProductsDirectory", { timeout: 15000 }, () => {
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

  it("renders from a cached priming default page without a render loop", async () => {
    const store = makeStore();
    await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
    await store.dispatch(productsApi.endpoints.getCategories.initiate());
    const requestsBeforeRender = getRequestLog().length;

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("row").length).toBeGreaterThan(1);
    });
    expect(screen.getAllByRole("row")).toHaveLength(13);
    expect(getRequestLog().length).toBe(requestsBeforeRender);
  });

  it("debounces the search into Redux and mirrors it to the URL once", async () => {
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

  it("mirrors a desktop category choice to the canonical URL with exactly one push", async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "All categories" }));
    fireEvent.click(await screen.findByRole("option", { name: "Laptops" }));

    expect(store.getState().filters.category).toBe("laptops");
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/products?category=laptops&page=1", {
      scroll: false,
    });
  });

  it("drawer Apply with category and sort dispatches once-canonical mirrored URL in one push", async () => {
    nav.search = "search=phone&page=2";
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    await screen.findByRole("option", { name: "Laptops" });
    fireEvent.click(screen.getByRole("option", { name: "Laptops" }));
    fireEvent.click(screen.getByRole("option", { name: "Price: low → high" }));
    nav.push.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(store.getState().filters).toEqual({
      search: "phone",
      category: "laptops",
      sort: "price_asc",
      page: 1,
    });
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith(
      "/products?search=phone&category=laptops&sort=price_asc&page=1",
      { scroll: false },
    );
  });

  it("keeps the list usable on category failure and refetches only categories on Retry", async () => {
    let categoryRequests = 0;
    server.use(
      http.get(`${API_ORIGIN}/products/categories`, () => {
        categoryRequests += 1;
        return HttpResponse.error();
      }),
    );
    nav.search = "category=smartphones&page=1";
    const store = makeStore();
    const { container } = render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    expect(await screen.findByText("Couldn't load categories")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Smartphones" })).toBeInTheDocument();
    expect(store.getState().filters.category).toBe("smartphones");
    await waitFor(() => {
      expect(container.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
    });
    expect(screen.queryByText("Couldn't load products")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(categoryRequests).toBe(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(categoryRequests).toBe(2);
    });
  });

  it("optimistically saves an edit, shows the Saving badge and success toast", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    let releasePatch: (() => void) | null = null;
    server.use(
      http.patch(`${API_ORIGIN}/products/:id`, async ({ request, params }) => {
        recordRequest(request);
        await new Promise<void>((resolve) => {
          releasePatch = resolve;
        });
        return HttpResponse.json({
          id: Number(params.id),
          title: "Essence Mascara Updated",
          price: 9.99,
        });
      }),
    );
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    const editButtons = await screen.findAllByRole("button", {
      name: "Edit Essence Mascara Lash Princess",
    });
    const firstEdit = editButtons[0];
    if (!firstEdit) throw new Error("Expected an edit button");
    const getsBeforeEdit = getRequestLog().filter((entry) => entry.startsWith("GET")).length;
    fireEvent.click(firstEdit);
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Essence Mascara Updated" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Save changes");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(screen.getAllByText("Essence Mascara Updated").length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText("Saving…").length).toBeGreaterThan(0);
    await waitFor(() => expect(releasePatch).not.toBeNull());
    act(() => releasePatch?.());

    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    expect(screen.getByText("Essence Mascara Updated - $9.99")).toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("PATCH"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBeforeEdit);
  });

  it("rolls back a failed delete, then retries the same DELETE once", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    const deleteButtons = await screen.findAllByRole("button", {
      name: "Delete Essence Mascara Lash Princess",
    });
    const firstDelete = deleteButtons[0];
    if (!firstDelete) throw new Error("Expected a delete button");
    const getsBeforeDelete = getRequestLog().filter((entry) => entry.startsWith("GET")).length;
    fireEvent.click(firstDelete);
    await screen.findByRole("dialog", { name: "Delete product?" });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't delete product");
    expect(screen.getByText("Rolled back to the previous list.")).toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(0);
    await waitFor(() => {
      expect(screen.getAllByText("Essence Mascara Lash Princess").length).toBeGreaterThan(0);
    });

    vi.mocked(Math.random).mockReturnValue(0.99);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    expect(
      screen.getByText("Essence Mascara Lash Princess removed from the directory."),
    ).toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(
      getsBeforeDelete,
    );
  });

  it("clamps a page emptied by an optimistic delete to page 1", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    nav.search = "page=2";
    const onlyProduct = PRODUCT_FIXTURES[0];
    if (!onlyProduct) throw new Error("Expected a product fixture");
    server.use(
      http.get(`${API_ORIGIN}/products`, ({ request }) => {
        recordRequest(request);
        const params = new URL(request.url).searchParams;
        const skip = Number(params.get("skip") ?? 0);
        if (skip === 12) {
          return HttpResponse.json({ products: [onlyProduct], total: 13, skip: 12, limit: 12 });
        }
        return HttpResponse.json({
          products: PRODUCT_FIXTURES.slice(0, 12),
          total: 12,
          skip: 0,
          limit: 12,
        });
      }),
    );
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    const deleteButtons = await screen.findAllByRole("button", {
      name: `Delete ${onlyProduct.title}`,
    });
    const firstDelete = deleteButtons[0];
    if (!firstDelete) throw new Error("Expected a delete button");
    fireEvent.click(firstDelete);
    await screen.findByRole("dialog", { name: "Delete product?" });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(store.getState().filters.page).toBe(1);
    });
    expect(nav.replace).toHaveBeenCalledWith("/products?page=1", { scroll: false });
    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
  });

  it("consumes a pending create once, shows Saving…, then clears the draft and keeps twelve rows", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    let releasePost: (() => void) | null = null;
    server.use(
      http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        recordRequest(request, body);
        await new Promise<void>((resolve) => {
          releasePost = resolve;
        });
        return HttpResponse.json({ id: 195 }, { status: 201 });
      }),
    );
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate();
    seedDraft(store);
    store.dispatch(queueCreate(pendingCreate));
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    await waitFor(() => {
      expect(editButtonFor(pendingCreate.product.title)).toBeDisabled();
      expect(deleteButtonFor(pendingCreate.product.title)).toBeDisabled();
      expect(screen.getAllByText("Saving…").length).toBeGreaterThan(0);
    });
    expect(store.getState().draft.pendingCreate).toBeNull();
    await waitFor(() => expect(releasePost).not.toBeNull());
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);

    act(() => releasePost?.());

    expect(await screen.findByText("Product created")).toBeInTheDocument();
    expect(
      screen.getByText(`${pendingCreate.product.title} added to the directory.`),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(editButtonFor(pendingCreate.product.title)).not.toBeDisabled();
      expect(deleteButtonFor(pendingCreate.product.title)).not.toBeDisabled();
    });
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.queryByText("Everyday Notebook 12")).not.toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(13);
    const posts = getRequestRecords().filter((entry) => entry.method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(pendingCreate.request);
  });

  it("rolls back a failed create with the draft intact, then retries the same create", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate();
    const draft = seedDraft(store);
    store.dispatch(queueCreate(pendingCreate));
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't create product");
    expect(
      screen.getByText("Your draft is still saved in this tab. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByText(pendingCreate.product.title)).not.toBeInTheDocument();
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(store.getState().draft.savedDraft).toEqual(draft);
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);

    vi.mocked(Math.random).mockReturnValue(0.99);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Product created")).toBeInTheDocument();
    expect(screen.getAllByText(pendingCreate.product.title).length).toBeGreaterThan(0);
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    const posts = getRequestRecords().filter((entry) => entry.method === "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(pendingCreate.request);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);
  });

  it("silently clears an expired pending create without patching, posting or clearing the draft", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate(Date.now() - PENDING_CREATE_MAX_AGE_MS - 1);
    const draft = seedDraft(store);
    store.dispatch(queueCreate(pendingCreate));
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    await waitFor(() => {
      expect(store.getState().draft.pendingCreate).toBeNull();
      expect(screen.getAllByRole("row")).toHaveLength(13);
    });
    expect(screen.queryByText(pendingCreate.product.title)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(store.getState().draft.savedDraft).toEqual(draft);
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);
  });

  it("silently clears a pending create when the pathname is not /products", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    nav.pathname = "/products/new";
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate();
    const draft = seedDraft(store);
    store.dispatch(queueCreate(pendingCreate));

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    await waitFor(() => {
      expect(store.getState().draft.pendingCreate).toBeNull();
    });
    expect(screen.queryByText(pendingCreate.product.title)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(store.getState().draft.savedDraft).toEqual(draft);
    expect(localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(0);
  });

  it("does not double-patch or double-post a pending create under StrictMode", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate();
    store.dispatch(queueCreate(pendingCreate));
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;

    render(
      <StrictMode>
        <Provider store={store}>
          <ProductsDirectory />
        </Provider>
      </StrictMode>,
    );

    expect(await screen.findByText("Product created")).toBeInTheDocument();
    await waitFor(() => {
      expect(editButtonFor(pendingCreate.product.title)).not.toBeDisabled();
    });
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);
    expect(screen.getAllByRole("row")).toHaveLength(13);
    const selected = productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(
      store.getState(),
    );
    const cached = selected.data?.products.filter((product) => product.id === CREATE_IDENTITY.id);
    expect(cached).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("POST"))).toHaveLength(1);
  });

  it("deletes a session-local row without DELETE and reveals the retained twelfth server row", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = makeStore();
    await preloadDirectory(store);
    const pendingCreate = makePendingCreate();
    patchProductCreate(store, pendingCreate.product);
    const getsBefore = getRequestLog().filter((entry) => entry.startsWith("GET")).length;

    render(
      <Provider store={store}>
        <ProductsDirectory />
      </Provider>,
    );

    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.queryAllByText("Everyday Notebook 12")).toHaveLength(0);

    fireEvent.click(deleteButtonFor(pendingCreate.product.title));
    await screen.findByRole("dialog", { name: "Delete product?" });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    expect(
      screen.getByText(`${pendingCreate.product.title} removed from the directory.`),
    ).toBeInTheDocument();
    expect(screen.queryAllByText(pendingCreate.product.title)).toHaveLength(0);
    expect(screen.getAllByText("Everyday Notebook 12").length).toBeGreaterThan(0);
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(getRequestLog().filter((entry) => entry.startsWith("DELETE"))).toHaveLength(0);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(getsBefore);
    expect(screen.getAllByRole("row")).toHaveLength(13);
  });
});
