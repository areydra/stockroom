import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft, writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES, toProductRequest } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { buildCreatedProduct, resetSessionProductSequenceForTests } from "@/lib/session-product";
import { makeStore } from "@/store";
import { productsApi } from "@/store/api/products-api";
import { queueCreate, saveDraft } from "@/store/product-draft-slice";
import type { ProductDraft } from "@/store/product-draft-slice";
import {
  API_ORIGIN,
  getRequestLog,
  getRequestRecords,
  recordRequest,
  resetRequestLog,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import { NewProductPage } from "../new/_components/NewProductPage";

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

type WizardOptions = {
  title: string;
  brand: string;
  categoryName?: string;
  description?: string;
  price?: string;
  stock?: string;
  discount?: string;
};

const FULL_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Browser Session Lamp",
  brand: "SmokeCo",
  category: "laptops",
  description: "A compact desk lamp with a warm amber shade and braided cord.",
  price: "24.50",
  stock: "7",
  discount: "5",
  variations: [{ color: "Black", size: "M", sku: "SKU-BLK-1001", extraPrice: "2.50" }],
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
  requiresSpecialHandling: true,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

function fillField(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function chooseCategory(name: string): Promise<void> {
  const trigger = document.getElementById("product-wizard-category");
  if (!(trigger instanceof HTMLButtonElement)) throw new Error("Expected category trigger");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("option", { name }));
}

async function fillWizardToReview(options: WizardOptions): Promise<void> {
  fillField("Product title", options.title);
  fillField("Brand", options.brand);
  await chooseCategory(options.categoryName ?? "Home Decoration");
  fillField(
    "Description",
    options.description ?? "A warm brass desk lamp for evening reading and gifting.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  fillField("Base price", options.price ?? "12.50");
  fillField("Stock quantity", options.stock ?? "3");
  if (options.discount) fillField("Discount (%)", options.discount);
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  fillField("Weight (kg)", "1.2");
  fillField("Width (cm)", "20");
  fillField("Height (cm)", "30");
  fillField("Depth (cm)", "12");
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  await screen.findByRole("heading", { name: "1 - Basic information" });
}

async function fillFullWizardToReview(): Promise<void> {
  fillField("Product title", FULL_VALUES.title);
  fillField("Brand", FULL_VALUES.brand);
  await chooseCategory("Laptops");
  fillField("Description", FULL_VALUES.description);
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  fillField("Base price", FULL_VALUES.price);
  fillField("Stock quantity", FULL_VALUES.stock);
  fillField("Discount (%)", FULL_VALUES.discount);
  fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
  fireEvent.change(await screen.findByLabelText("Color 1"), { target: { value: "Black" } });
  fireEvent.change(screen.getByLabelText("Size 1"), { target: { value: "M" } });
  fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: "SKU-BLK-1001" } });
  fireEvent.change(screen.getByLabelText("Extra price 1"), { target: { value: "2.50" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  fillField("Weight (kg)", FULL_VALUES.weight);
  fillField("Width (cm)", FULL_VALUES.width);
  fillField("Height (cm)", FULL_VALUES.height);
  fillField("Depth (cm)", FULL_VALUES.depth);
  fireEvent.click(screen.getByLabelText("Requires special fragile handling"));
  fireEvent.click(screen.getByLabelText("Hazardous material disclaimer"));
  fillField("Special shipping notes", FULL_VALUES.specialShippingNotes);
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  await screen.findByRole("heading", { name: "1 - Basic information" });
}

async function saveWizardToHandoff(): Promise<ReturnType<typeof makeStore>> {
  const view = renderWithStore(<NewProductPage />);
  await screen.findByLabelText("Product title");
  await fillWizardToReview({
    title: "Retry Lamp",
    brand: "Lume",
    categoryName: "Laptops",
    price: "0.50",
  });
  const save = screen.getByRole("button", { name: "Save product" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }));
  const { store } = view;
  view.unmount();
  return store;
}

async function openHandoffDirectory(store: ReturnType<typeof makeStore>) {
  nav.pathname = "/products";
  nav.search = "page=1";
  nav.push.mockClear();
  nav.replace.mockClear();
  resetRequestLog();
  return renderWithStore(<ProductsPage />, { store });
}

async function createAndOpenDirectory(options: WizardOptions) {
  nav.search = "page=1";
  nav.pathname = "/products";
  nav.push.mockReset();
  nav.replace.mockReset();
  const view = renderWithStore(<NewProductPage />);
  await screen.findByLabelText("Product title");
  await fillWizardToReview(options);
  const save = screen.getByRole("button", { name: "Save product" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }));
  const { store } = view;
  view.unmount();
  const directory = await openHandoffDirectory(store);
  return { store, directory };
}

function createPosts() {
  return getRequestRecords().filter((record) => record.method === "POST");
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

function makeDraft(): ProductDraft {
  return {
    schemaVersion: 1,
    values: { ...FULL_VALUES, title: "Lifecycle Lamp" },
    currentStep: 4,
    savedAt: "2026-12-17T00:00:00.000Z",
  };
}

beforeEach(() => {
  window.localStorage.clear();
  resetRequestLog();
  resetSessionProductSequenceForTests();
  nav.search = "page=1";
  nav.pathname = "/products";
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("products route integration: create handoff", () => {
  it("creates a session product from the wizard, posts once with the mapped body and leaves no extra GET", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    let releasePost: (() => void) | null = null;
    let postBody: unknown = null;
    server.use(
      http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
        postBody = await request.json();
        recordRequest(request, postBody);
        await new Promise<void>((resolve) => {
          releasePost = resolve;
        });
        return HttpResponse.json({ id: 195, title: FULL_VALUES.title }, { status: 201 });
      }),
    );

    const wizard = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillFullWizardToReview();
    const save = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }),
    );
    const { store } = wizard;
    wizard.unmount();

    nav.pathname = "/products";
    nav.search = "page=1";
    nav.push.mockClear();
    nav.replace.mockClear();
    resetRequestLog();
    const directory = renderWithStore(<ProductsPage />, { store });

    await screen.findAllByText("Browser Session Lamp");
    await waitFor(() => expect(releasePost).not.toBeNull());
    expect(postBody).toEqual(toProductRequest(FULL_VALUES));
    expect(createPosts()).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(0);
    expect(screen.getAllByText("Saving…").length).toBeGreaterThan(0);
    const editButtons = await screen.findAllByRole("button", {
      name: "Edit Browser Session Lamp",
    });
    expect(editButtons.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);

    act(() => releasePost?.());
    expect(await screen.findByText("Product created")).toBeInTheDocument();
    expect(screen.getByText("Browser Session Lamp added to the directory.")).toBeInTheDocument();
    await waitFor(() => {
      const enabled = screen
        .getAllByRole("button", { name: "Edit Browser Session Lamp" })
        .every((button) => !(button as HTMLButtonElement).disabled);
      expect(enabled).toBe(true);
    });
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.getAllByText("LAP-SMO-BRO-001").length).toBeGreaterThan(0);
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
    expect(readProductDraft()).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(createPosts()).toHaveLength(1);
    expect(getRequestLog().filter((entry) => entry.startsWith("GET"))).toHaveLength(0);
    expect(nav.push).not.toHaveBeenCalled();
    expect(directory.container.querySelectorAll("table tbody tr")).toHaveLength(12);
  });

  it("rolls back a simulated create failure without POST, keeps the draft, and retries one POST after rapid clicks", async () => {
    const store = await saveWizardToHandoff();
    const draftBefore = readProductDraft();
    expect(draftBefore?.currentStep).toBe(4);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const directory = await openHandoffDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(
      within(alert).getByText("Your draft is still saved in this tab. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryAllByText("Retry Lamp")).toHaveLength(0);
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(store.getState().draft.savedDraft).toEqual(draftBefore);
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(createPosts()).toHaveLength(0);
    expect(productRequests()).toHaveLength(0);

    vi.mocked(Math.random).mockReturnValue(0.99);
    const retry = within(alert).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });
    await waitFor(() => expect(retry).toBeDisabled());
    expect(await screen.findByText("Product created")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText("Retry Lamp").length).toBeGreaterThan(0));
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    const posts = createPosts();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(
      toProductRequest({
        ...EMPTY_PRODUCT_FORM_VALUES,
        title: "Retry Lamp",
        brand: "Lume",
        category: "laptops",
        description: "A warm brass desk lamp for evening reading and gifting.",
        price: "0.50",
        stock: "3",
        weight: "1.2",
        width: "20",
        height: "30",
        depth: "12",
      }),
    );
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
    expect(readProductDraft()).toBeNull();
    expect(productRequests()).toHaveLength(0);
    directory.unmount();
  });

  it("rolls back an HTTP 500 create failure after one failing POST and keeps the draft", async () => {
    const store = await saveWizardToHandoff();
    const draftBefore = readProductDraft();
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.post(`${API_ORIGIN}/products/add`, async ({ request }) => {
        const body = await request.json();
        recordRequest(request, body);
        return HttpResponse.json({ message: "boom" }, { status: 500 });
      }),
    );
    await openHandoffDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText("Retry Lamp")).toHaveLength(0);
    expect(createPosts()).toHaveLength(1);
    expect(createPosts()[0]?.body).toMatchObject({ title: "Retry Lamp", price: 0.5 });
    expect(store.getState().draft.savedDraft).toEqual(draftBefore);
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(productRequests()).toHaveLength(0);
  });

  it("rolls back a network create failure after one failing POST and keeps the draft", async () => {
    const store = await saveWizardToHandoff();
    const draftBefore = readProductDraft();
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.post(`${API_ORIGIN}/products/add`, ({ request }) => {
        recordRequest(request);
        return HttpResponse.error();
      }),
    );
    await openHandoffDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText("Retry Lamp")).toHaveLength(0);
    expect(createPosts()).toHaveLength(1);
    expect(store.getState().draft.savedDraft).toEqual(draftBefore);
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(productRequests()).toHaveLength(0);
  });

  it("keeps repeated creates as distinct session rows with sequential SKUs and starts the next wizard blank", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const first = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillWizardToReview({
      title: "Repeat Lamp",
      brand: "Lume",
      categoryName: "Laptops",
      price: "12",
    });
    const firstSave = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(firstSave).toBeEnabled());
    fireEvent.click(firstSave);
    await waitFor(() => expect(nav.push).toHaveBeenCalledTimes(1));
    const { store } = first;
    first.unmount();

    const firstDirectory = await openHandoffDirectory(store);
    expect(await screen.findByText("Product created")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("1–12 of 195")).toBeInTheDocument());
    expect(screen.getAllByText("LAP-LUM-REP-001").length).toBeGreaterThan(0);
    firstDirectory.unmount();

    nav.push.mockClear();
    const second = renderWithStore(<NewProductPage />, { store });
    await screen.findByLabelText("Product title");
    await waitFor(() => expect(screen.getByLabelText("Product title")).toHaveValue(""));
    expect(
      screen.queryByRole("dialog", { name: "Resume saved product draft?" }),
    ).not.toBeInTheDocument();
    expect(readProductDraft()).toBeNull();
    await fillWizardToReview({
      title: "Repeat Lamp",
      brand: "Lume",
      categoryName: "Laptops",
      price: "12",
    });
    const secondSave = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(secondSave).toBeEnabled());
    fireEvent.click(secondSave);
    await waitFor(() => expect(nav.push).toHaveBeenCalledTimes(1));
    second.unmount();

    await openHandoffDirectory(store);
    expect(await screen.findByText("Product created")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("1–12 of 196")).toBeInTheDocument());
    expect(screen.getAllByText("LAP-LUM-REP-001").length).toBeGreaterThan(0);
    expect(screen.getAllByText("LAP-LUM-REP-002").length).toBeGreaterThan(0);
    const cached = productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(
      store.getState(),
    );
    const sessionRows = cached.data?.products.filter((product) => product.isSessionLocal);
    expect(sessionRows?.map((product) => product.id)).toEqual([-2, -1]);
    expect(sessionRows?.map((product) => product.sku)).toEqual([
      "LAP-LUM-REP-002",
      "LAP-LUM-REP-001",
    ]);
    expect(createPosts()).toHaveLength(1);
    expect(productRequests()).toHaveLength(0);
  });

  it("silently clears an expired or off-route handoff without row, POST or draft loss", async () => {
    const store = makeStore();
    await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
    await store.dispatch(productsApi.endpoints.getCategories.initiate());
    const draft = makeDraft();
    store.dispatch(saveDraft(draft));
    writeProductDraft(draft);
    const view = renderWithStore(<ProductsPage />, { store });
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    const pendingValues: ProductWizardFormValues = { ...FULL_VALUES, title: "Lifecycle Lamp" };
    const pendingProduct = buildCreatedProduct(pendingValues, {
      id: -91,
      sku: "HOM-LUM-LIF-091",
    });
    const pendingRequest = toProductRequest(pendingValues);
    const requestsBefore = getRequestRecords().length;

    store.dispatch(
      queueCreate({
        product: pendingProduct,
        request: pendingRequest,
        queuedAt: Date.now() - 6000,
      }),
    );
    await waitFor(() => expect(store.getState().draft.pendingCreate).toBeNull());
    expect(screen.queryAllByText("Lifecycle Lamp")).toHaveLength(0);
    expect(createPosts()).toHaveLength(0);
    expect(getRequestRecords()).toHaveLength(requestsBefore);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(store.getState().draft.savedDraft).toEqual(draft);

    nav.pathname = "/products/new";
    view.rerender(<ProductsPage />);
    store.dispatch(
      queueCreate({ product: pendingProduct, request: pendingRequest, queuedAt: Date.now() }),
    );
    await waitFor(() => expect(store.getState().draft.pendingCreate).toBeNull());
    expect(screen.queryAllByText("Lifecycle Lamp")).toHaveLength(0);
    expect(createPosts()).toHaveLength(0);
    expect(getRequestRecords()).toHaveLength(requestsBefore);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();
  });

  it("uses the full-list overlay for search, category and sort after a create and places the session row correctly", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const { directory } = await createAndOpenDirectory({
      title: "Goodwill Lamp",
      brand: "Lume",
      categoryName: "Laptops",
      price: "0.50",
    });
    expect(await screen.findByText("Product created")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("1–12 of 195")).toBeInTheDocument());

    resetRequestLog();
    nav.search = "search=goodwill&page=1";
    directory.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = productRequests().find((entry) => entry.pathname === "/products/search");
      expect(request?.search).toBe("?q=goodwill&limit=0");
    });
    expect(await screen.findByText("1–1 of 1")).toBeInTheDocument();
    expect(screen.getAllByText("Goodwill Lamp").length).toBeGreaterThan(0);

    resetRequestLog();
    nav.search = "category=laptops&page=1";
    directory.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = productRequests().find(
        (entry) => entry.pathname === "/products/category/laptops",
      );
      expect(request?.search).toBe("?limit=0");
    });
    expect(screen.getAllByText("Goodwill Lamp").length).toBeGreaterThan(0);
    expect(productRequests().every((request) => !request.search.includes("skip="))).toBe(true);

    resetRequestLog();
    nav.search = "sort=price_asc&page=1";
    directory.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = productRequests().find((entry) => entry.pathname === "/products");
      expect(request?.search).toBe("?limit=0&sortBy=price&order=asc");
    });
    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    const ascRows = screen.getAllByRole("row");
    const ascFirst = ascRows[1];
    if (!ascFirst) throw new Error("Expected first data row");
    expect(within(ascFirst).getByText("Goodwill Lamp")).toBeInTheDocument();

    resetRequestLog();
    nav.search = "sort=price_desc&page=17";
    directory.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = productRequests().find((entry) => entry.pathname === "/products");
      expect(request?.search).toBe("?limit=0&sortBy=price&order=desc");
    });
    expect(await screen.findByText("193–195 of 195")).toBeInTheDocument();
    const descRows = screen.getAllByRole("row");
    const descLast = descRows[descRows.length - 1];
    if (!descLast) throw new Error("Expected last data row");
    expect(within(descLast).getByText("Goodwill Lamp")).toBeInTheDocument();
    expect(productRequests().every((request) => !request.search.includes("skip="))).toBe(true);
  });
});
