import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { buildCreatedProduct, resetSessionProductSequenceForTests } from "@/lib/session-product";
import { makeStore } from "@/store";
import { patchProductCreate } from "@/store/api/cache-patch";
import { productsApi } from "@/store/api/products-api";
import { completeCreate } from "@/store/product-draft-slice";
import { getRequestRecords, resetRequestLog } from "@/testing/msw/handlers";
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

const SESSION_VALUES: ProductWizardFormValues = {
  ...EMPTY_PRODUCT_FORM_VALUES,
  title: "Session Glow Lamp",
  brand: "Lume",
  category: "home-decoration",
  description: "A warm brass desk lamp with a glowing shade for evening reading.",
  price: "29.99",
  stock: "8",
  discount: "10",
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
  weight: "1.2",
  width: "20",
  height: "30",
  depth: "12",
  requiresSpecialHandling: true,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

async function seedSessionStore() {
  const store = makeStore();
  await store.dispatch(productsApi.endpoints.getProducts.initiate({ limit: 12, skip: 0 }));
  await store.dispatch(productsApi.endpoints.getCategories.initiate());
  const product = buildCreatedProduct(SESSION_VALUES, { id: -1, sku: "HOM-LUM-SES-001" });
  patchProductCreate(store, product);
  store.dispatch(completeCreate());
  return store;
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
  const dialog = await screen.findByRole("dialog", { name: "Product preview" });
  return { trigger, dialog };
}

async function advanceFromStepOne(): Promise<void> {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  await screen.findByText("Save changes");
}

function patchRequests() {
  return getRequestRecords().filter((record) => record.method === "PUT");
}

function deleteRequests() {
  return getRequestRecords().filter((record) => record.method === "DELETE");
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
  vi.restoreAllMocks();
});

describe("products route integration: local edit flows", () => {
  it("prefills all created fields including variations and handling, validates variation SKU and does not write a draft", async () => {
    const store = await seedSessionStore();
    renderWithStore(<ProductsPage />, { store });
    await screen.findAllByText("Session Glow Lamp");
    const { dialog } = await openEditFor("Session Glow Lamp");

    expect(
      within(dialog).getByText("HOM-LUM-SES-001 - Home Decoration - step 1 of 4"),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Product title")).toHaveValue("Session Glow Lamp");
    expect(within(dialog).getByLabelText("Brand")).toHaveValue("Lume");
    expect(within(dialog).getByLabelText("Category")).toHaveTextContent("Home Decoration");
    expect(within(dialog).getByLabelText("Description")).toHaveValue(SESSION_VALUES.description);

    fireEvent.click(within(dialog).getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByText("HOM-LUM-SES-001 - Home Decoration - step 2 of 4"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Base price")).toHaveValue("29.99");
    expect(screen.getByLabelText("Stock quantity")).toHaveValue("8");
    expect(screen.getByLabelText("Discount (%)")).toHaveValue("10");
    expect(screen.getByLabelText("Color 1")).toHaveValue("Red");
    expect(screen.getByLabelText("Size 1")).toHaveValue("M");
    expect(screen.getByLabelText("SKU code 1")).toHaveValue("SKU-RED-1001");
    expect(screen.getByLabelText("Extra price 1")).toHaveValue("2");

    fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: "SKU-GR-1003" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Use SKU-XXX-0000")).toBeInTheDocument();
    expect(screen.getByText("HOM-LUM-SES-001 - Home Decoration - step 2 of 4")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: "SKU-RED-1001" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByText("HOM-LUM-SES-001 - Home Decoration - step 3 of 4"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Weight (kg)")).toHaveValue("1.2");
    expect(screen.getByLabelText("Width (cm)")).toHaveValue("20");
    expect(screen.getByLabelText("Height (cm)")).toHaveValue("30");
    expect(screen.getByLabelText("Depth (cm)")).toHaveValue("12");
    expect(screen.getByLabelText("Requires special fragile handling")).toBeChecked();
    expect(screen.getByLabelText("Hazardous material disclaimer")).toBeChecked();
    expect(screen.getByLabelText("Special shipping notes")).toHaveValue(
      "Packed in foam and double-boxed.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(
      await screen.findByRole("heading", { name: "1 - Basic information" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Red / M")).toBeInTheDocument();
    expect(screen.getByText("Packed in foam and double-boxed.")).toBeInTheDocument();
    expect(window.localStorage.getItem("stockroom.product-draft.v1")).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(
      screen.queryByRole("dialog", { name: "Resume saved product draft?" }),
    ).not.toBeInTheDocument();
  });

  it("rolls back a simulated local edit failure, retries locally without PUT or GET, and reopens with the edited values", async () => {
    const store = await seedSessionStore();
    renderWithStore(<ProductsPage />, { store });
    await screen.findAllByText("Session Glow Lamp");
    const getsBefore = getRequestRecords().filter((record) => record.method === "GET").length;
    await openEditFor("Session Glow Lamp");
    fireEvent.change(screen.getByLabelText("Product title"), {
      target: { value: "Session Glow Lamp Pro" },
    });
    await advanceFromStepOne();

    vi.spyOn(Math, "random").mockReturnValue(0.1);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't update product")).toBeInTheDocument();
    expect(within(alert).getByText("Rolled back to the previous values.")).toBeInTheDocument();
    expect(screen.getAllByText("Session Glow Lamp").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("Session Glow Lamp Pro")).toHaveLength(0);
    expect(patchRequests()).toHaveLength(0);
    expect(getRequestRecords().filter((record) => record.method === "GET")).toHaveLength(
      getsBefore,
    );

    vi.mocked(Math.random).mockReturnValue(0.99);
    const retry = within(alert).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });
    await waitFor(() => expect(retry).toBeDisabled());
    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    expect(screen.getByText("Session Glow Lamp Pro - $29.99")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByText("Session Glow Lamp Pro").length).toBeGreaterThan(0),
    );
    expect(screen.queryAllByText("Session Glow Lamp")).toHaveLength(0);
    const cached = productsApi.endpoints.getProducts
      .select({ limit: 12, skip: 0 })(store.getState())
      .data?.products.find((product) => product.id === -1);
    expect(cached).toMatchObject({
      title: "Session Glow Lamp Pro",
      isSessionLocal: true,
    });
    expect(patchRequests()).toHaveLength(0);
    expect(getRequestRecords().filter((record) => record.method === "GET")).toHaveLength(
      getsBefore,
    );

    await openEditFor("Session Glow Lamp Pro");
    expect(screen.getByLabelText("Product title")).toHaveValue("Session Glow Lamp Pro");
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Edit product" }), { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Edit product" })).not.toBeInTheDocument(),
    );
  });

  it("previews a created session product from cache without any GET", async () => {
    const store = await seedSessionStore();
    renderWithStore(<ProductsPage />, { store });
    await screen.findAllByText("Session Glow Lamp");
    const requestsBefore = getRequestRecords().length;

    const { trigger, dialog } = await openPreviewFor("Session Glow Lamp");
    expect(within(dialog).getByText("Session Glow Lamp")).toBeInTheDocument();
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
    expect(dialog.querySelector('[aria-busy="true"]')).toBeNull();
    expect(within(dialog).getByText("$29.99")).toBeInTheDocument();
    expect(within(dialog).getByText("Packed in foam and double-boxed.")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Edit shipping" })).not.toBeInTheDocument();
    expect(getRequestRecords()).toHaveLength(requestsBefore);

    fireEvent.click(within(dialog).getByRole("button", { name: "Close product preview" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Product preview" })).not.toBeInTheDocument(),
    );
    expect(document.activeElement).toBe(trigger);
  });

  it("removes a locally edited session row from a mismatched category overlay without PUT or GET", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = await seedSessionStore();
    resetRequestLog();
    const view = renderWithStore(<ProductsPage />, { store });
    await screen.findAllByText("Session Glow Lamp");

    nav.search = "category=home-decoration&page=1";
    view.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = getRequestRecords().find(
        (record) =>
          record.method === "GET" && record.pathname === "/products/category/home-decoration",
      );
      expect(request?.search).toBe("?limit=0");
    });
    await waitFor(() => expect(screen.getAllByText("Session Glow Lamp").length).toBeGreaterThan(0));
    const getsBeforeEdit = getRequestRecords().filter((record) => record.method === "GET").length;

    await openEditFor("Session Glow Lamp");
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Edit product" })).getByLabelText("Category"),
    );
    fireEvent.click(await screen.findByRole("option", { name: "Smartphones" }));
    await advanceFromStepOne();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Product updated")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryAllByText("Session Glow Lamp")).toHaveLength(0));
    const cached = productsApi.endpoints.getProducts
      .select({ limit: 12, skip: 0 })(store.getState())
      .data?.products.find((product) => product.id === -1);
    expect(cached?.category).toBe("smartphones");
    expect(cached?.isSessionLocal).toBe(true);
    expect(patchRequests()).toHaveLength(0);
    expect(deleteRequests()).toHaveLength(0);
    expect(getRequestRecords().filter((record) => record.method === "GET")).toHaveLength(
      getsBeforeEdit,
    );
  });
});
