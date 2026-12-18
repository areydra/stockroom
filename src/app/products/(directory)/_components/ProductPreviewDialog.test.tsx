import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";
import { productsApi } from "@/store/api/products-api";
import { renderWithStore } from "@/testing/render";
import type { Product } from "@/types/product.types";

import { ProductPreviewDialog } from "./ProductPreviewDialog";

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
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 2.5 }],
  requiresSpecialHandling: true,
  hazardousMaterialDisclaimer: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

async function renderPreview({
  onClose = vi.fn(),
  loading = false,
}: {
  onClose?: () => void;
  loading?: boolean;
} = {}) {
  const store = makeStore();
  await store.dispatch(productsApi.endpoints.getCategories.initiate());
  const view = renderWithStore(
    <ProductPreviewDialog
      product={PRODUCT}
      loading={loading}
      onClose={onClose}
    />,
    { store },
  );
  return { onClose, unmount: view.unmount };
}

describe("ProductPreviewDialog", () => {
  it("renders all create/edit values read-only with no stepper or form actions", async () => {
    await renderPreview();

    const dialog = await screen.findByRole("dialog", { name: "Product preview" });
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(screen.getByRole("heading", { name: "Product preview" })).toBeInTheDocument();
    expect(screen.getByText("BEA-ESS-ESS-001 - Beauty")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1 - Basic information" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 - Pricing & variations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3 - Shipping & supplier" })).toBeInTheDocument();
    expect(screen.getByText("Essence Mascara Lash Princess")).toBeInTheDocument();
    expect(screen.getByText("Red / M")).toBeInTheDocument();
    expect(screen.getByText("SKU-RED-1001")).toBeInTheDocument();
    expect(screen.getByText("$2.50")).toBeInTheDocument();
    expect(screen.getByText("Packed in foam and double-boxed.")).toBeInTheDocument();
    expect(screen.queryByText(/step 1 of 4/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit basic information" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit pricing and variations" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit shipping" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close product preview" })).toBeInTheDocument();
  });

  it("renders a review-shaped loading skeleton while the preview product is loading", async () => {
    await renderPreview({ loading: true });

    const dialog = await screen.findByRole("dialog", { name: "Product preview" });
    expect(within(dialog).getByRole("status")).toHaveTextContent("Loading product preview...");
    expect(dialog.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Product preview" })).toBeInTheDocument();
    expect(screen.queryByText(PRODUCT.title)).not.toBeInTheDocument();
    expect(screen.queryByText("BEA-ESS-ESS-001 - Beauty")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "1 - Basic information" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close product preview" })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Product preview" }));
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
      const { onClose } = await renderPreview();
      const dialog = await screen.findByRole("dialog", { name: "Product preview" });
      expect(dialog.className).toContain("max-md:animate-sheet-in");
      expect(dialog.className).toContain("md:animate-dialog-in");

      fireEvent.click(screen.getByRole("button", { name: "Close product preview" }));

      expect(onClose).not.toHaveBeenCalled();
      expect(dialog).toHaveAttribute("data-dialog-state", "closing");
      expect(dialog.className).toContain("max-md:animate-sheet-out");
      expect(dialog.className).toContain("md:animate-dialog-out");

      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
      fireEvent.animationEnd(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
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

  it("closes immediately when reduced motion is preferred", async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
    const originalGetAnimations = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      "getAnimations",
    );
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(
        (query: string) =>
          ({
            matches: query === "(prefers-reduced-motion: reduce)",
            media: query,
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
      const { onClose } = await renderPreview();
      await screen.findByRole("dialog", { name: "Product preview" });
      fireEvent.click(screen.getByRole("button", { name: "Close product preview" }));
      expect(onClose).toHaveBeenCalledTimes(1);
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

  it("focuses the heading and closes via the close button or Escape", async () => {
    const first = await renderPreview();
    const heading = screen.getByRole("heading", { name: "Product preview" });
    expect(document.activeElement).toBe(heading);

    fireEvent.click(screen.getByRole("button", { name: "Close product preview" }));
    expect(first.onClose).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = await renderPreview();
    const dialog = screen.getByRole("dialog", { name: "Product preview" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(second.onClose).toHaveBeenCalledTimes(1);
  });
});
