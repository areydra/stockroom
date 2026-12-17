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

async function openDeleteFor(title: string) {
  const deleteButtons = await screen.findAllByRole("button", { name: `Delete ${title}` });
  const trigger = deleteButtons[0];
  if (!trigger) throw new Error(`Missing delete button for ${title}`);
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Delete product?" });
  return { trigger, dialog };
}

function deleteRequests() {
  return getRequestRecords().filter((record) => record.method === "DELETE");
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

describe("products route integration: local delete flows", () => {
  it("closes with Cancel or Escape without deleting the session row or sending DELETE", async () => {
    const store = await seedSessionStore();
    resetRequestLog();
    renderWithStore(<ProductsPage />, { store });
    const title = "Session Glow Lamp";
    await screen.findAllByText(title);
    const { trigger, dialog } = await openDeleteFor(title);

    expect(
      within(dialog).getByText(
        `${title} will be removed from the directory. Past transactions keep their lines.`,
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Delete product?" })).not.toBeInTheDocument(),
    );
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const secondDialog = await screen.findByRole("dialog", { name: "Delete product?" });
    fireEvent.keyDown(secondDialog, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Delete product?" })).not.toBeInTheDocument(),
    );
    expect(document.activeElement).toBe(trigger);
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    expect(deleteRequests()).toHaveLength(0);
    expect(productRequests()).toHaveLength(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rolls back a simulated local delete failure, retries locally without DELETE or GET, and reveals the retained twelfth server row", async () => {
    const store = await seedSessionStore();
    renderWithStore(<ProductsPage />, { store });
    const title = "Session Glow Lamp";
    await screen.findAllByText(title);
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.queryAllByText("Everyday Notebook 12")).toHaveLength(0);
    const getsBefore = productRequests().length;

    await openDeleteFor(title);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete product?" })).getByRole("button", {
        name: "Delete",
      }),
    );

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't delete product")).toBeInTheDocument();
    expect(within(alert).getByText("Rolled back to the previous list.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(title).length).toBeGreaterThan(0));
    expect(screen.getByText("1–12 of 195")).toBeInTheDocument();
    expect(screen.queryAllByText("Everyday Notebook 12")).toHaveLength(0);
    expect(deleteRequests()).toHaveLength(0);
    expect(productRequests()).toHaveLength(getsBefore);

    vi.mocked(Math.random).mockReturnValue(0.99);
    const retry = within(alert).getByRole("button", { name: "Retry" });
    act(() => {
      retry.click();
      retry.click();
    });
    await waitFor(() => expect(retry).toBeDisabled());
    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    expect(screen.getByText(`${title} removed from the directory.`)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryAllByText(title)).toHaveLength(0));
    expect(screen.getAllByText("Everyday Notebook 12").length).toBeGreaterThan(0);
    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(deleteRequests()).toHaveLength(0);
    expect(productRequests()).toHaveLength(getsBefore);
  });

  it("removes a session row from a filtered overlay immediately without DELETE or GET", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const store = await seedSessionStore();
    resetRequestLog();
    const view = renderWithStore(<ProductsPage />, { store });
    await screen.findAllByText("Session Glow Lamp");

    nav.search = "search=session&page=1";
    view.rerender(<ProductsPage />);
    await waitFor(() => {
      const request = productRequests().find((entry) => entry.pathname === "/products/search");
      expect(request?.search).toBe("?q=session&limit=0");
    });
    expect(await screen.findByText("1–1 of 1")).toBeInTheDocument();
    const getsBeforeDelete = productRequests().length;

    await openDeleteFor("Session Glow Lamp");
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete product?" })).getByRole("button", {
        name: "Delete",
      }),
    );

    expect(await screen.findByText("Product deleted")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryAllByText("Session Glow Lamp")).toHaveLength(0));
    expect(screen.getByRole("heading", { name: "No products match" })).toBeInTheDocument();
    expect(screen.getByText("0–0 of 0")).toBeInTheDocument();
    expect(deleteRequests()).toHaveLength(0);
    expect(productRequests()).toHaveLength(getsBeforeDelete);
    expect(store.getState().draft.sessionLocalCreated).toBe(true);
    expect(store.getState().draft.pendingCreate).toBeNull();
    const cached = productsApi.endpoints.getProducts
      .select({ limit: 12, skip: 0 })(store.getState())
      .data?.products.find((product) => product.id === -1);
    expect(cached).toBeUndefined();
  });

  it("returns to 194 server rows without the session row on a fresh store reload", async () => {
    const oldStore = await seedSessionStore();
    const oldView = renderWithStore(<ProductsPage />, { store: oldStore });
    await screen.findAllByText("Session Glow Lamp");
    oldView.unmount();

    resetRequestLog();
    const freshStore = makeStore();
    renderWithStore(<ProductsPage />, { store: freshStore });
    expect(await screen.findByText("1–12 of 194")).toBeInTheDocument();
    expect(screen.queryAllByText("Session Glow Lamp")).toHaveLength(0);
    expect(screen.getAllByText("Everyday Notebook 12").length).toBeGreaterThan(0);
    expect(freshStore.getState().draft.sessionLocalCreated).toBe(false);
    expect(productRequests().length).toBeGreaterThanOrEqual(1);
    expect(deleteRequests()).toHaveLength(0);
  });
});
