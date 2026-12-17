import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderToString } from "react-dom/server";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft, writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { resetSessionProductSequenceForTests } from "@/lib/session-product";
import { makeStore } from "@/store";
import type { ProductDraft } from "@/store/product-draft-slice";
import { API_ORIGIN, getRequestRecords, resetRequestLog } from "@/testing/msw/handlers";
import { server } from "@/testing/msw/server";
import { renderWithStore } from "@/testing/render";

import { NewProductPage } from "./NewProductPage";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

function makeStoredDraft(overrides: Partial<ProductDraft> = {}): ProductDraft {
  const values: ProductWizardFormValues = {
    ...EMPTY_PRODUCT_FORM_VALUES,
    title: "Oak desk",
    brand: "Lume",
    category: "home-decoration",
    description: "A warm brass desk lamp for evening reading.",
    price: "19.99",
    stock: "5",
    discount: "10",
    variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
    weight: "1.2",
    width: "20",
    height: "30",
    depth: "12",
  };
  return {
    schemaVersion: 1,
    values,
    currentStep: 2,
    savedAt: "2026-12-17T10:00:00.000Z",
    ...overrides,
  };
}

function fillField(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function fillStepOne(): Promise<void> {
  fillField("Product title", "Desk lamp");
  fillField("Brand", "Lume");
  const trigger = document.getElementById("product-wizard-category");
  if (!(trigger instanceof HTMLButtonElement)) throw new Error("Expected category trigger");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("option", { name: "Home Decoration" }));
  fillField("Description", "A warm brass desk lamp for evening reading.");
}

async function fillStepTwo(): Promise<void> {
  fillField("Base price", "19.99");
  fillField("Stock quantity", "5");
}

async function fillStepThree(): Promise<void> {
  fillField("Weight (kg)", "1.2");
  fillField("Width (cm)", "20");
  fillField("Height (cm)", "30");
  fillField("Depth (cm)", "12");
}

async function fillValidWizardToReview(): Promise<void> {
  await fillStepOne();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Base price");
  await fillStepTwo();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByLabelText("Weight (kg)");
  await fillStepThree();
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
  await screen.findByRole("heading", { name: "1 - Basic information" });
}

function primingRequests() {
  return getRequestRecords().filter(
    (record) => record.method === "GET" && record.pathname === "/products",
  );
}

function addRequests() {
  return getRequestRecords().filter((record) => record.method === "POST");
}

beforeEach(() => {
  window.localStorage.clear();
  resetRequestLog();
  resetSessionProductSequenceForTests();
  nav.push.mockReset();
  nav.replace.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("NewProductPage", () => {
  it("renders the shared skeleton inside an aria-busy main before hydration", () => {
    const html = renderToString(
      <Provider store={makeStore()}>
        <NewProductPage />
      </Provider>,
    );

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Loading product draft…");
    expect(html).toContain("Product title");
    expect(html).toContain("3–100 characters");
    expect(html).not.toContain('id="product-wizard-title"');
    expect(html).not.toContain(">Continue</button>");
  });

  it("renders a blank Step 1 with only Continue and primes the directory page once", async () => {
    const { store } = renderWithStore(<NewProductPage />);

    expect(screen.getByRole("heading", { level: 1, name: "New product" })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).not.toHaveAttribute("aria-busy");
    expect(screen.getAllByRole("main")).toHaveLength(1);
    const stepper = screen.getByRole("list", { name: "Product steps" });
    expect(within(stepper).getByText("Basic info")).toBeInTheDocument();
    expect(within(stepper).getByText("Pricing & stock")).toBeInTheDocument();
    expect(within(stepper).getByText("Shipping")).toBeInTheDocument();
    expect(within(stepper).getByText("Review")).toBeInTheDocument();

    expect(await screen.findByLabelText("Product title")).toHaveValue("");
    expect(screen.getByLabelText("Brand")).toHaveValue("");
    expect(screen.getByLabelText("Description")).toHaveValue("");
    expect(screen.getByText("3–100 characters")).toBeInTheDocument();
    expect(screen.getByText("Minimum 20 characters")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();

    await waitFor(() => expect(primingRequests()).toHaveLength(1));
    const priming = primingRequests()[0];
    expect(priming?.search).toContain("limit=12");
    expect(priming?.search).toContain("skip=0");
    expect(addRequests()).toHaveLength(0);
  });

  it("shows Step 1 validation errors, sets aria state, focuses the first invalid control and sends no POST", async () => {
    const { store } = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    fillField("Product title", "Al");
    fillField("Description", "Too short.");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText("Brand is required")).toBeInTheDocument();
    expect(screen.getByText("Select a category", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Description must be at least 20 characters")).toBeInTheDocument();

    const title = screen.getByLabelText("Product title");
    expect(title).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByLabelText("Product title")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(addRequests()).toHaveLength(0);
    expect(store.getState().draft.pendingCreate).toBeNull();
  });

  it("advances to Step 2, returns to Step 1 keeping values, and mirrors step changes into the draft", async () => {
    renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillStepOne();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    await waitFor(() => expect(readProductDraft()?.currentStep).toBe(2));

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByLabelText("Product title")).toHaveValue("Desk lamp");
    expect(screen.getByLabelText("Brand")).toHaveValue("Lume");
    expect(screen.getByLabelText("Description")).toHaveValue(
      "A warm brass desk lamp for evening reading.",
    );
    await waitFor(() => expect(readProductDraft()?.currentStep).toBe(1));
  });

  it("adds and removes variations after autosave without mutating frozen draft values", async () => {
    renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillStepOne();
    await waitFor(() => expect(readProductDraft()?.values.title).toBe("Desk lamp"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");

    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    expect(await screen.findByLabelText("Color 1")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Color 1"), { target: { value: "Red" } });
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    expect(await screen.findByLabelText("Color 2")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Color 2"), { target: { value: "Blue" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove variation 1" }));

    await waitFor(() => expect(screen.queryByLabelText("Color 2")).not.toBeInTheDocument());
    expect(screen.getByLabelText("Color 1")).toHaveValue("Blue");
    await waitFor(() => {
      const stored = readProductDraft();
      expect(stored?.values.variations).toHaveLength(1);
      expect(stored?.values.variations[0]?.color).toBe("Blue");
    });
  });

  it("validates through Review, preserves values across review Edit, and queues the create handoff on Save", async () => {
    const { store } = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillValidWizardToReview();

    expect(screen.getByRole("heading", { name: "2 - Pricing & variations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3 - Shipping & supplier" })).toBeInTheDocument();
    expect(screen.getByText("No variations")).toBeInTheDocument();
    expect(screen.getByText("Home Decoration")).toBeInTheDocument();

    const editBasic = screen.getByRole("button", { name: "Edit basic information" });
    expect(screen.getByRole("button", { name: "Edit pricing and variations" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit shipping" })).toBeInTheDocument();

    fireEvent.click(editBasic);
    expect(await screen.findByLabelText("Product title")).toHaveValue("Desk lamp");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });

    const saveButton = screen.getByRole("button", { name: "Save product" });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/products?page=1", { scroll: false }),
    );
    expect(nav.push).toHaveBeenCalledTimes(1);

    const pending = store.getState().draft.pendingCreate;
    expect(pending?.product).toMatchObject({
      id: -1,
      sku: "HOM-LUM-DES-001",
      title: "Desk lamp",
      isSessionLocal: true,
    });
    expect(readProductDraft()?.currentStep).toBe(4);
    await waitFor(() => expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled());
    expect(addRequests()).toHaveLength(0);
  });

  it("opens the Resume dialog for a stored draft and restores values and step on Resume", async () => {
    const stored = makeStoredDraft();
    writeProductDraft(stored);
    renderWithStore(<NewProductPage />);

    const dialog = await screen.findByRole("dialog", {
      name: "Resume saved product draft?",
    });
    expect(
      within(dialog).getByText(
        "You have an unfinished draft for Oak desk. Continue where you left off?",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Resume" })).toHaveFocus();

    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Resume saved product draft?" }),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByLabelText("Base price")).toHaveValue("19.99");
    await waitFor(() => expect(screen.getByLabelText("Base price")).toHaveFocus());
    expect(readProductDraft()).toEqual(stored);
    expect(addRequests()).toHaveLength(0);
  });

  it("discards the stored draft, resets to blank Step 1 and focuses Product title", async () => {
    writeProductDraft(makeStoredDraft());
    const { store } = renderWithStore(<NewProductPage />);

    const dialog = await screen.findByRole("dialog", {
      name: "Resume saved product draft?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Discard" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Resume saved product draft?" }),
      ).not.toBeInTheDocument(),
    );
    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("");
    await waitFor(() => expect(title).toHaveFocus());
    expect(readProductDraft()).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(addRequests()).toHaveLength(0);
  });

  it("disables Save and shows the inline priming error with a working Retry while keeping other actions usable", async () => {
    let primingCount = 0;
    let shouldFail = true;
    server.use(
      http.get(`${API_ORIGIN}/products`, () => {
        primingCount += 1;
        if (shouldFail) return new HttpResponse(null, { status: 500 });
        return HttpResponse.json({ products: [], total: 194, skip: 0, limit: 12 });
      }),
    );
    const { store } = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillValidWizardToReview();

    expect(screen.getByText("Couldn't load the directory. Try again.")).toBeInTheDocument();
    const saveButton = screen.getByRole("button", { name: "Save product" });
    expect(saveButton).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Saving…" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByLabelText("Weight (kg)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() =>
      expect(screen.queryByText("Couldn't load the directory. Try again.")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Save product" })).toBeEnabled());
    expect(primingCount).toBeGreaterThanOrEqual(2);
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(nav.push).not.toHaveBeenCalled();
    expect(addRequests()).toHaveLength(0);
  });

  it("keeps Save disabled with its normal label while priming is fetching, then enables it when priming settles", async () => {
    let releasePriming: (() => void) | null = null;
    server.use(
      http.get(`${API_ORIGIN}/products`, async () => {
        await new Promise<void>((resolve) => {
          releasePriming = resolve;
        });
        return HttpResponse.json({ products: [], total: 194, skip: 0, limit: 12 });
      }),
    );
    renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillValidWizardToReview();
    await waitFor(() => expect(releasePriming).not.toBeNull());

    const saveButton = screen.getByRole("button", { name: "Save product" });
    expect(saveButton).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Saving…" })).not.toBeInTheDocument();
    expect(screen.queryByText("Couldn't load the directory. Try again.")).not.toBeInTheDocument();

    act(() => {
      releasePriming?.();
    });

    await waitFor(() => expect(screen.getByRole("button", { name: "Save product" })).toBeEnabled());
  });
});
