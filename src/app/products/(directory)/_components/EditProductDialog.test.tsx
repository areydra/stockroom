import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import type { Product, UpdateProductRequest } from "@/types/product.types";

import { EditProductDialog } from "./EditProductDialog";

const PRODUCT: Product = {
  id: 1,
  title: "Essence Mascara Lash Princess",
  description: "A long enough product description for validation.",
  category: "beauty",
  price: 9.99,
  discountPercentage: 10,
  rating: 4.5,
  stock: 99,
  brand: "Essence",
  sku: "BEA-ESS-ESS-001",
  weight: 1,
  dimensions: { width: 10, height: 20, depth: 30 },
  availabilityStatus: "In Stock",
  thumbnail: "",
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
  requiresSpecialHandling: false,
};

function renderDialog(
  product: Product = PRODUCT,
  onClose = vi.fn(),
  onSave = vi.fn<(request: UpdateProductRequest) => void>(),
) {
  const view = render(
    <Provider store={makeStore()}>
      <EditProductDialog
        product={product}
        onClose={onClose}
        onSave={onSave}
      />
    </Provider>,
  );
  return { onClose, onSave, unmount: view.unmount };
}

describe("EditProductDialog", () => {
  it("is prefilled from the product, advances steps, and Back keeps entered values", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });

    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty - step 1 of 4")).toBeInTheDocument();
    const title = screen.getByLabelText("Product title");
    expect(title).toHaveValue("Essence Mascara Lash Princess");
    expect(screen.getByLabelText("Brand")).toHaveValue("Essence");
    expect(screen.getByLabelText("Description")).toHaveValue(
      "A long enough product description for validation.",
    );

    fireEvent.change(title, { target: { value: "Updated title" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("BEA-ESS-ESS-001 - Beauty - step 2 of 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Base price")).toHaveValue("9.99");

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Product title")).toHaveValue("Updated title");
  });

  it("blocks step 1 on invalid fields and focuses the first invalid field", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });

    const title = screen.getByLabelText("Product title");
    fireEvent.change(title, { target: { value: "Al" } });
    fireEvent.change(screen.getByLabelText("Brand"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "short" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText("Brand is required")).toBeInTheDocument();
    expect(screen.getByText("Description must be at least 20 characters")).toBeInTheDocument();
    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty - step 1 of 4")).toBeInTheDocument();
    expect(document.activeElement).toBe(title);
  });

  it("validates step 2 and keeps the step when invalid", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");

    fireEvent.change(screen.getByLabelText("Base price"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Stock quantity"), { target: { value: "1.5" } });
    fireEvent.change(screen.getByLabelText("Discount (%)"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Price must be greater than 0")).toBeInTheDocument();
    expect(
      screen.getByText("Stock quantity must be a whole number, 0 or more"),
    ).toBeInTheDocument();
    expect(screen.getByText("Discount must be between 0 and 99")).toBeInTheDocument();
    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty - step 2 of 4")).toBeInTheDocument();
  });

  it("validates fragile conditional fields, hides them when unchecked, and shows the review cards", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    const fragile = await screen.findByLabelText("Requires special fragile handling");
    fireEvent.click(fragile);
    expect(screen.getByLabelText("Hazardous material disclaimer")).toBeInTheDocument();
    expect(screen.getByLabelText("Special shipping notes")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Special shipping notes"), {
      target: { value: "Fragile." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Review" }));

    expect(
      await screen.findByText("Hazardous material disclaimer must be checked"),
    ).toBeInTheDocument();
    expect(screen.getByText("Shipping notes must be at least 10 characters")).toBeInTheDocument();
    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty - step 3 of 4")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Requires special fragile handling"));
    expect(screen.queryByLabelText("Hazardous material disclaimer")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Special shipping notes")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByText("1 - Basic information")).toBeInTheDocument();
    expect(screen.getByText("2 - Pricing & variations")).toBeInTheDocument();
    expect(screen.getByText("3 - Shipping & supplier")).toBeInTheDocument();
    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty - step 4 of 4")).toBeInTheDocument();
  });

  it("shows review values, jumps with Edit, and saves the mapped payload once", async () => {
    const { onSave } = renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));

    expect(await screen.findByText("1 - Basic information")).toBeInTheDocument();
    expect(screen.getAllByText("Essence Mascara Lash Princess").length).toBeGreaterThan(0);
    expect(screen.getByText("Beauty")).toBeInTheDocument();

    const pricingEdit = screen.getByRole("button", { name: "Edit pricing and variations" });
    fireEvent.click(pricingEdit);
    expect(await screen.findByLabelText("Base price")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Save changes");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onSave.mock.calls[0]?.[0]).toEqual({
      title: "Essence Mascara Lash Princess",
      brand: "Essence",
      category: "beauty",
      description: "A long enough product description for validation.",
      price: 9.99,
      stock: 99,
      discountPercentage: 10,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 }],
      weight: 1,
      dimensions: { width: 10, height: 20, depth: 30 },
      requiresSpecialHandling: false,
    });
    expect(onSave.mock.calls[0]?.[0]).not.toHaveProperty("hazardousMaterialDisclaimer");
    expect(onSave.mock.calls[0]?.[0]).not.toHaveProperty("specialShippingNotes");
  });

  it("requires a category selection", async () => {
    const { onSave } = renderDialog({ ...PRODUCT, category: "" });
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Select a category")).toBeInTheDocument();
    expect(screen.getByText(/BEA-ESS-ESS-001 - .*step 1 of 4/)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("renders variation rows with column heads, add/remove controls, and focuses the new Color field", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");

    const firstColor = await screen.findByRole("textbox", { name: "Color 1" });
    expect(firstColor).toHaveValue("Red");
    expect(screen.getByText("COLOR")).toBeInTheDocument();
    expect(screen.getByText("SIZE")).toBeInTheDocument();
    expect(screen.getByText("SKU CODE")).toBeInTheDocument();
    expect(screen.getByText("EXTRA PRICE")).toBeInTheDocument();
    expect(
      screen.getByText(
        "One row per variation. SKU format: SKU-XXX-0000, duplicate codes are rejected.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));

    const secondColor = await screen.findByRole("textbox", { name: "Color 2" });
    await waitFor(() => {
      expect(document.activeElement).toBe(secondColor);
    });
    const removeSecond = screen.getByRole("button", { name: "Remove variation 2" });
    expect(secondColor.closest("[data-variation-card]")).toContainElement(removeSecond);
    expect(screen.getAllByText("Color")).toHaveLength(2);

    fireEvent.click(removeSecond);
    expect(screen.queryByRole("textbox", { name: "Color 2" })).not.toBeInTheDocument();
  });

  it("shows Use SKU-XXX-0000 for malformed SKUs and Duplicate SKU code on the later duplicate row", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");

    const firstSku = await screen.findByRole("textbox", { name: "SKU code 1" });
    fireEvent.change(firstSku, { target: { value: "SKU-GR-1003" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Use SKU-XXX-0000")).toBeInTheDocument();

    fireEvent.change(firstSku, { target: { value: "SKU-RED-1001" } });
    fireEvent.click(screen.getByRole("button", { name: "Add variation" }));
    const secondSku = await screen.findByRole("textbox", { name: "SKU code 2" });
    fireEvent.change(secondSku, { target: { value: "sku-red-1001" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Duplicate SKU code")).toBeInTheDocument();
  });

  it("keeps the footer actions outside the scrollable step region", async () => {
    renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Base price");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByLabelText("Weight (kg)");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));

    await screen.findByText("1 - Basic information");
    const scrollRegion = document.querySelector<HTMLElement>("[data-edit-scroll]");
    expect(scrollRegion).not.toBeNull();
    if (!scrollRegion) throw new Error("Expected edit scroll region");
    expect(within(scrollRegion).getByText("1 - Basic information")).toBeInTheDocument();
    expect(scrollRegion.contains(screen.getByRole("button", { name: "Save changes" }))).toBe(false);
    expect(scrollRegion.contains(screen.getByRole("button", { name: "Back" }))).toBe(false);
  });

  it("stays in the closing state until the exit animation ends", async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    const originalGetAnimations = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      "getAnimations",
    );
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(
        () =>
          ({
            matches: false,
            media: "",
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
          }) as unknown as MediaQueryList,
      ),
    });
    Object.defineProperty(HTMLDialogElement.prototype, "getAnimations", {
      configurable: true,
      writable: true,
      value: vi.fn(() => []),
    });

    try {
      const { onClose, onSave } = renderDialog();
      await screen.findByRole("dialog", { name: "Edit product" });
      const dialog = screen.getByRole("dialog", { name: "Edit product" });
      fireEvent.click(screen.getByRole("button", { name: "Close edit product" }));

      expect(onClose).not.toHaveBeenCalled();
      expect(dialog).toHaveAttribute("data-dialog-state", "closing");

      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSave).not.toHaveBeenCalled();
    } finally {
      if (originalMatchMedia) {
        Object.defineProperty(window, "matchMedia", originalMatchMedia);
      } else {
        delete (window as unknown as { matchMedia?: unknown }).matchMedia;
      }
      if (originalGetAnimations) {
        Object.defineProperty(HTMLDialogElement.prototype, "getAnimations", originalGetAnimations);
      } else {
        delete (HTMLDialogElement.prototype as unknown as { getAnimations?: unknown })
          .getAnimations;
      }
    }
  });

  it("closes without saving on X and Escape", async () => {
    const first = renderDialog();
    await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.click(screen.getByRole("button", { name: "Close edit product" }));
    expect(first.onClose).toHaveBeenCalledTimes(1);
    expect(first.onSave).not.toHaveBeenCalled();
    first.unmount();

    const second = renderDialog();
    const dialog = await screen.findByRole("dialog", { name: "Edit product" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(second.onClose).toHaveBeenCalledTimes(1);
    expect(second.onSave).not.toHaveBeenCalled();
  });
});
