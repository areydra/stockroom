import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft, writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES, toProductRequest } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { resetSessionProductSequenceForTests } from "@/lib/session-product";
import type { AppStore } from "@/store";
import { productsApi } from "@/store/api/products-api";
import type { ProductDraft } from "@/store/product-draft-slice";
import {
  API_ORIGIN,
  getRequestRecords,
  recordRequest,
  resetRequestLog,
} from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import ProductsPage from "../(directory)/page";

import { NewProductPage } from "./_components/NewProductPage";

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

const CUSTOM_VALUES: ProductWizardFormValues = {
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

const GATED_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Fragile Lamp",
  brand: "Lume",
  category: "laptops",
  description: "A warm brass lamp for fragile shipping checks.",
  price: "19.99",
  stock: "4",
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
  requiresSpecialHandling: true,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

const SIMPLE_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Plain Lamp",
  brand: "Lume",
  category: "laptops",
  description: "A plain lamp shipped without special handling.",
  price: "19.99",
  stock: "4",
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
};

type WizardFillOptions = { leaveFragileIncomplete?: boolean };

function fillField(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function chooseCategory(name: string): Promise<void> {
  const trigger = document.getElementById("product-wizard-category");
  if (!(trigger instanceof HTMLButtonElement)) throw new Error("Expected category trigger");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("option", { name }));
}

async function fillWizardToReview(
  values: ProductWizardFormValues,
  options: WizardFillOptions = {},
): Promise<void> {
  fillField("Product title", values.title);
  fillField("Brand", values.brand);
  await chooseCategory("Laptops");
  fillField("Description", values.description);
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  fillField("Base price", values.price);
  fillField("Stock quantity", values.stock);
  if (values.discount) fillField("Discount (%)", values.discount);
  const variation = values.variations[0];
  if (variation) {
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    fireEvent.change(await screen.findByLabelText("Color 1"), {
      target: { value: variation.color },
    });
    fireEvent.change(screen.getByLabelText("Size 1"), { target: { value: variation.size } });
    fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: variation.sku } });
    fireEvent.change(screen.getByLabelText("Extra price 1"), {
      target: { value: variation.extraPrice },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  fillField("Weight (kg)", values.weight);
  fillField("Width (cm)", values.width);
  fillField("Height (cm)", values.height);
  fillField("Depth (cm)", values.depth);
  if (values.requiresSpecialHandling) {
    fireEvent.click(screen.getByLabelText("Requires special fragile handling"));
    if (!options.leaveFragileIncomplete) {
      fireEvent.click(screen.getByLabelText("Hazardous material disclaimer"));
      fillField("Special shipping notes", values.specialShippingNotes);
    }
  }
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  if (!options.leaveFragileIncomplete) {
    await screen.findByRole("heading", { name: "1 - Basic information" });
  }
}

async function submitWizard(values: ProductWizardFormValues): Promise<AppStore> {
  const view = renderWithStore(<NewProductPage />);
  await screen.findByLabelText("Product title");
  await fillWizardToReview(values);
  const save = screen.getByRole("button", { name: "Save product" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }));
  const { store } = view;
  view.unmount();
  return store;
}

function openDirectory(store: AppStore) {
  nav.pathname = "/products";
  nav.search = "page=1";
  nav.push.mockClear();
  nav.replace.mockClear();
  return renderWithStore(<ProductsPage />, { store });
}

function createPosts() {
  return getRequestRecords().filter((record) => record.method === "POST");
}

function findCreatedToast(): Promise<HTMLElement> {
  return screen.findByText("Product created", {}, { timeout: 3000 });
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

describe("new product route integration: wizard submission with MSW", () => {
  it("submits a blank wizard through Review with the default MSW handler and writes one POST", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = await submitWizard(CUSTOM_VALUES);
    expect(nav.push).toHaveBeenCalledTimes(1);

    const directory = openDirectory(store);
    await screen.findAllByText(CUSTOM_VALUES.title);
    expect(await findCreatedToast()).toBeInTheDocument();
    expect(screen.getByText("Browser Session Lamp added to the directory.")).toBeInTheDocument();
    await waitFor(() => {
      const enabled = screen
        .getAllByRole("button", { name: "Edit Browser Session Lamp" })
        .every((button) => !(button as HTMLButtonElement).disabled);
      expect(enabled).toBe(true);
    });
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.getAllByText("LAP-SMO-BRO-001").length).toBeGreaterThan(0);
    expect(directory.container.querySelectorAll("table tbody tr")).toHaveLength(12);

    const posts = createPosts();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.pathname).toBe("/products/add");
    expect(posts[0]?.body).toEqual(toProductRequest(CUSTOM_VALUES));
    const cached = productsApi.endpoints.getProducts.select({ limit: 12, skip: 0 })(
      store.getState(),
    ).data;
    expect(cached?.total).toBe(195);
    expect(cached?.products.find((item) => item.id === -1)).toMatchObject({
      title: CUSTOM_VALUES.title,
      sku: "LAP-SMO-BRO-001",
      price: 24.5,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: CUSTOM_VALUES.specialShippingNotes,
      isSessionLocal: true,
    });

    const gets = getRequestRecords()
      .filter((record) => record.method === "GET")
      .map((record) => `${record.pathname}${record.search}`)
      .sort();
    expect(gets).toEqual(["/products/categories", "/products?limit=12&skip=0"].sort());

    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
    expect(readProductDraft()).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("gates the fragile fields, tags the conditional body and trims shipping notes", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const view = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillWizardToReview(GATED_VALUES, { leaveFragileIncomplete: true });

    expect(
      await screen.findByText("Hazardous material disclaimer must be checked"),
    ).toBeInTheDocument();
    expect(screen.getByText("Shipping notes are required")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText("Hazardous material disclaimer")).toHaveFocus(),
    );
    expect(createPosts()).toHaveLength(0);
    expect(nav.push).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText("Hazardous material disclaimer"));
    fillField("Special shipping notes", "   Packed in foam and double-boxed.   ");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });
    const save = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }),
    );
    const { store } = view;
    view.unmount();
    resetRequestLog();

    openDirectory(store);
    expect(await findCreatedToast()).toBeInTheDocument();
    const posts = createPosts();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(toProductRequest(GATED_VALUES));
    expect(posts[0]?.body).toMatchObject({
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Packed in foam and double-boxed.",
    });
  });

  it("omits the conditional shipping fields from the body when fragile handling is off", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = await submitWizard(SIMPLE_VALUES);
    resetRequestLog();
    openDirectory(store);
    expect(await findCreatedToast()).toBeInTheDocument();
    const posts = createPosts();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(toProductRequest(SIMPLE_VALUES));
    expect(posts[0]?.body).not.toHaveProperty("hazardousMaterialDisclaimer");
    expect(posts[0]?.body).not.toHaveProperty("specialShippingNotes");
  });

  it("keeps a restored invalid Review draft on the invalid step and sends no POST", async () => {
    const draft: ProductDraft = {
      schemaVersion: 1,
      values: { ...CUSTOM_VALUES, title: "Al" },
      currentStep: 4,
      savedAt: "2026-12-17T00:00:00.000Z",
    };
    writeProductDraft(draft);
    const view = renderWithStore(<NewProductPage />);

    const dialog = await screen.findByRole("dialog", { name: "Resume saved product draft?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });
    const save = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);

    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("Al");
    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveFocus());
    expect(view.store.getState().draft.pendingCreate).toBeNull();
    expect(view.store.getState().draft.savedDraft).toMatchObject({
      schemaVersion: 1,
      currentStep: 1,
      values: { ...draft.values, title: "Al" },
    });
    expect(readProductDraft()).toMatchObject({
      schemaVersion: 1,
      currentStep: 1,
      values: { ...draft.values, title: "Al" },
    });
    expect(createPosts()).toHaveLength(0);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("rolls back a simulated failure without a POST and retries the same create once", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const store = await submitWizard(CUSTOM_VALUES);
    resetRequestLog();
    openDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(
      within(alert).getByText("Your draft is still saved in this tab. Try again."),
    ).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText(CUSTOM_VALUES.title)).toHaveLength(0);
    expect(createPosts()).toHaveLength(0);
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(store.getState().draft.savedDraft?.values.title).toBe(CUSTOM_VALUES.title);
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();

    vi.mocked(Math.random).mockReturnValue(0.99);
    act(() => {
      within(alert).getByRole("button", { name: "Retry" }).click();
    });
    expect(await findCreatedToast()).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    const posts = createPosts();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.body).toEqual(toProductRequest(CUSTOM_VALUES));
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(readProductDraft()).toBeNull();
  });

  it("rolls back an HTTP 500 create after one POST and retries with the default handler", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.post(
        `${API_ORIGIN}/products/add`,
        async ({ request }) => {
          const body = await request.json();
          recordRequest(request, body);
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        },
        { once: true },
      ),
    );
    const store = await submitWizard(CUSTOM_VALUES);
    resetRequestLog();
    openDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText(CUSTOM_VALUES.title)).toHaveLength(0);
    const failedPosts = createPosts();
    expect(failedPosts).toHaveLength(1);
    expect(failedPosts[0]?.body).toEqual(toProductRequest(CUSTOM_VALUES));
    expect(store.getState().draft.savedDraft?.values.title).toBe(CUSTOM_VALUES.title);
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).not.toBeNull();

    act(() => {
      within(alert).getByRole("button", { name: "Retry" }).click();
    });
    expect(await findCreatedToast()).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    const posts = createPosts();
    expect(posts).toHaveLength(2);
    expect(posts[1]?.body).toEqual(toProductRequest(CUSTOM_VALUES));
    expect(store.getState().draft.savedDraft).toBeNull();
  });

  it("rolls back a network error after one failed POST and keeps the draft", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(
      http.post(`${API_ORIGIN}/products/add`, ({ request }) => {
        recordRequest(request);
        return HttpResponse.error();
      }),
    );
    const store = await submitWizard(CUSTOM_VALUES);
    resetRequestLog();
    openDirectory(store);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't create product")).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText(CUSTOM_VALUES.title)).toHaveLength(0);
    expect(createPosts()).toHaveLength(1);
    expect(store.getState().draft.savedDraft?.values.title).toBe(CUSTOM_VALUES.title);
    expect(readProductDraft()).not.toBeNull();
  });

  it("shows the priming error with a retry that restores Save and allows submission", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    server.use(http.get(`${API_ORIGIN}/products`, () => new HttpResponse(null, { status: 500 })));
    const view = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillWizardToReview(CUSTOM_VALUES);

    expect(screen.getByText("Couldn't load the directory. Try again.")).toBeInTheDocument();
    const disabledSave = screen.getByRole("button", { name: "Save product" });
    expect(disabledSave).toBeDisabled();
    expect(createPosts()).toHaveLength(0);
    expect(nav.push).not.toHaveBeenCalled();

    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(screen.queryByText("Couldn't load the directory. Try again.")).not.toBeInTheDocument(),
    );
    const save = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }),
    );
    const { store } = view;
    view.unmount();
    resetRequestLog();

    openDirectory(store);
    expect(await findCreatedToast()).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    expect(createPosts()).toHaveLength(1);
  });

  it("queues one handoff and navigation when Save product is clicked twice rapidly", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const view = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillWizardToReview(CUSTOM_VALUES);
    const save = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(save).toBeEnabled());

    act(() => {
      save.click();
      save.click();
    });

    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }),
    );
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(view.store.getState().draft.pendingCreate?.product.id).toBe(-1);

    const { store } = view;
    view.unmount();
    resetRequestLog();
    openDirectory(store);
    expect(await findCreatedToast()).toBeInTheDocument();
    expect(await screen.findByText("1–12 of 195")).toBeInTheDocument();
    expect(createPosts()).toHaveLength(1);
  });
});
