import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import { readProductDraft, writeProductDraft } from "@/lib/product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES } from "@/lib/product-wizard-defaults";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import { resetSessionProductSequenceForTests } from "@/lib/session-product";
import type { ProductDraft } from "@/store/product-draft-slice";
import { getRequestRecords, resetRequestLog } from "@/testing/msw/handlers";
import { renderWithStore } from "@/testing/render";

import { NewProductPage } from "./_components/NewProductPage";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));

function fillField(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function chooseCategory(name: string): Promise<void> {
  const trigger = document.getElementById("product-wizard-category");
  if (!(trigger instanceof HTMLButtonElement)) throw new Error("Expected category trigger");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("option", { name }));
}

async function fillStepOne(title = "Desk lamp", brand = "Lume"): Promise<void> {
  fillField("Product title", title);
  fillField("Brand", brand);
  await chooseCategory("Home Decoration");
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

describe("new product route integration: wizard", () => {
  it("validates each step, focuses first invalid fields, shows fragile fields and keeps values through Review Edit", async () => {
    renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    fillField("Product title", "Al");
    fillField("Description", "Too short.");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText("Brand is required")).toBeInTheDocument();
    expect(screen.getByText("Select a category", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Description must be at least 20 characters")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Product title")).toHaveFocus());
    expect(addRequests()).toHaveLength(0);

    await fillStepOne();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Price must be greater than 0")).toBeInTheDocument();
    expect(
      screen.getByText("Stock quantity must be a whole number, 0 or more"),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Base price")).toHaveFocus());

    await fillStepTwo();
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    const colorOne = await screen.findByLabelText("Color 1");
    fireEvent.change(colorOne, { target: { value: "Red" } });
    fireEvent.change(screen.getByLabelText("Size 1"), { target: { value: "M" } });
    fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: "SKU-RED-1001" } });
    fireEvent.change(screen.getByLabelText("Color 2"), { target: { value: "Blue" } });
    fireEvent.change(screen.getByLabelText("Size 2"), { target: { value: "L" } });
    const secondSku = screen.getByLabelText("SKU code 2");
    fireEvent.change(secondSku, { target: { value: "sku-red-1001" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Duplicate SKU code")).toBeInTheDocument();
    await waitFor(() => expect(secondSku).toHaveFocus());

    fireEvent.change(secondSku, { target: { value: "SKU-BLU-1002" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");

    await fillStepThree();
    fireEvent.click(screen.getByLabelText("Requires special fragile handling"));
    expect(screen.getByLabelText("Hazardous material disclaimer")).toBeInTheDocument();
    expect(screen.getByLabelText("Special shipping notes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(
      await screen.findByText("Hazardous material disclaimer must be checked"),
    ).toBeInTheDocument();
    expect(screen.getByText("Shipping notes are required")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText("Hazardous material disclaimer")).toHaveFocus(),
    );

    fireEvent.click(screen.getByLabelText("Hazardous material disclaimer"));
    fireEvent.change(screen.getByLabelText("Special shipping notes"), {
      target: { value: "Fragile glass lamp, double-boxed." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });
    expect(screen.getByText("Red / M")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit basic information" }));
    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("Desk lamp");
    fireEvent.change(title, { target: { value: "Desk lamp revised" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    expect(screen.getByLabelText("Color 1")).toHaveValue("Red");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(
      await screen.findByRole("heading", { name: "1 - Basic information" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Desk lamp revised").length).toBeGreaterThan(0);
    expect(screen.getByText("Fragile glass lamp, double-boxed.")).toBeInTheDocument();
  });

  it("jumps from a restored Review step to the first invalid step, focuses its field and sends no POST", async () => {
    const draft = makeStoredDraft({
      currentStep: 4,
      values: {
        ...makeStoredDraft().values,
        title: "Al",
      },
    });
    writeProductDraft(draft);
    const { store } = renderWithStore(<NewProductPage />);

    const dialog = await screen.findByRole("dialog", { name: "Resume saved product draft?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Resume" }));
    await screen.findByRole("heading", { name: "1 - Basic information" });
    const saveButton = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(saveButton).toBeEnabled());
    fireEvent.click(saveButton);

    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("Al");
    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveFocus());
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(addRequests()).toHaveLength(0);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("autosaves values across steps and variations, then resumes the stored step and focus", async () => {
    const first = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");

    await fillStepOne("Oak desk");
    await waitFor(() => expect(readProductDraft()?.values.title).toBe("Oak desk"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    await fillStepTwo();
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    fireEvent.change(await screen.findByLabelText("Color 1"), { target: { value: "Red" } });
    fireEvent.change(screen.getByLabelText("Size 1"), { target: { value: "M" } });
    fireEvent.change(screen.getByLabelText("SKU code 1"), { target: { value: "SKU-RED-1001" } });
    fireEvent.change(screen.getByLabelText("Extra price 1"), { target: { value: "2" } });

    await waitFor(() => {
      const stored = readProductDraft();
      expect(stored?.currentStep).toBe(2);
      expect(stored?.values.price).toBe("19.99");
      expect(stored?.values.variations).toHaveLength(1);
      expect(stored?.values.variations[0]).toEqual({
        color: "Red",
        size: "M",
        sku: "SKU-RED-1001",
        extraPrice: "2",
      });
    });
    const storedBefore = readProductDraft();
    first.unmount();

    const second = renderWithStore(<NewProductPage />);
    const dialog = await screen.findByRole("dialog", { name: "Resume saved product draft?" });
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
    const price = await screen.findByLabelText("Base price");
    expect(price).toHaveValue("19.99");
    expect(screen.getByLabelText("Color 1")).toHaveValue("Red");
    expect(screen.getByLabelText("Extra price 1")).toHaveValue("2");
    await waitFor(() => expect(price).toHaveFocus());
    expect(readProductDraft()).toEqual(storedBefore);
    expect(addRequests()).toHaveLength(0);
    second.unmount();
  });

  it("discards a stored draft, resets to blank Step 1 and focuses Product title", async () => {
    writeProductDraft(makeStoredDraft());
    const { store } = renderWithStore(<NewProductPage />);

    const dialog = await screen.findByRole("dialog", { name: "Resume saved product draft?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Discard" }));

    const title = await screen.findByLabelText("Product title");
    expect(title).toHaveValue("");
    expect(screen.getByLabelText("Brand")).toHaveValue("");
    expect(screen.getByLabelText("Description")).toHaveValue("");
    await waitFor(() => expect(title).toHaveFocus());
    expect(readProductDraft()).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(store.getState().draft.savedDraft).toBeNull();
    expect(store.getState().draft.pendingCreate).toBeNull();
    expect(addRequests()).toHaveLength(0);
  });

  it("clears draft when Step 1 returns to blank, ignores corrupt or future drafts, and tolerates storage failures", async () => {
    const first = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    fillField("Product title", "Temporary");
    await waitFor(() => expect(readProductDraft()?.values.title).toBe("Temporary"));
    fillField("Product title", "");
    await waitFor(() => expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull());
    expect(first.store.getState().draft.savedDraft).toBeNull();
    first.unmount();

    window.localStorage.setItem(PRODUCT_DRAFT_STORAGE_KEY, "{broken");
    const second = renderWithStore(<NewProductPage />);
    expect(await screen.findByLabelText("Product title")).toHaveValue("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    second.unmount();

    window.localStorage.setItem(
      PRODUCT_DRAFT_STORAGE_KEY,
      JSON.stringify({ ...makeStoredDraft(), schemaVersion: 2 }),
    );
    const third = renderWithStore(<NewProductPage />);
    expect(await screen.findByLabelText("Product title")).toHaveValue("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    third.unmount();

    const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const fourth = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    fillField("Product title", "Quota lamp");
    await waitFor(() =>
      expect(fourth.store.getState().draft.savedDraft?.values.title).toBe("Quota lamp"),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    fourth.unmount();
  });

  it("queues the create handoff from Step 4, saves the Step 4 draft and navigates once with no POST", async () => {
    const { store } = renderWithStore(<NewProductPage />);
    await screen.findByLabelText("Product title");
    await fillValidWizardToReview();

    const saveButton = screen.getByRole("button", { name: "Save product" });
    await waitFor(() => expect(saveButton).toBeEnabled());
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
    expect(pending?.request).toMatchObject({
      title: "Desk lamp",
      brand: "Lume",
      category: "home-decoration",
      price: 19.99,
      stock: 5,
      variations: [],
      requiresSpecialHandling: false,
    });
    expect(readProductDraft()?.currentStep).toBe(4);
    expect(addRequests()).toHaveLength(0);
    await waitFor(() => expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled());
    act(() => {
      expect(store.getState().draft.savedDraft?.currentStep).toBe(4);
    });
  });
});
