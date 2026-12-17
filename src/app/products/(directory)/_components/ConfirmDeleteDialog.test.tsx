import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Product } from "@/types/product.types";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

const PRODUCT: Product = {
  id: 1,
  title: "Essence Mascara Lash Princess",
  description: "Description",
  category: "beauty",
  price: 9.99,
  discountPercentage: 0,
  rating: 4.5,
  stock: 10,
  brand: "Essence",
  sku: "BEA-ESS-ESS-001",
  weight: 1,
  dimensions: { width: 1, height: 1, depth: 1 },
  availabilityStatus: "In Stock",
  thumbnail: "",
  variations: [],
  requiresSpecialHandling: false,
};

describe("ConfirmDeleteDialog", () => {
  it("renders copy and initially focuses Cancel", async () => {
    render(
      <ConfirmDeleteDialog
        product={PRODUCT}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    const dialog = await screen.findByRole("dialog", { name: "Delete product?" });
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByText(
        "Essence Mascara Lash Princess will be removed from the directory. Past transactions keep their lines.",
      ),
    ).toBeInTheDocument();
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(document.activeElement).toBe(cancel);
  });

  it("closes with no confirmation on Cancel or Escape", async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDeleteDialog
        product={PRODUCT}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );
    await screen.findByRole("dialog", { name: "Delete product?" });

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("calls onConfirm and onClose when Delete is confirmed", async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDeleteDialog
        product={PRODUCT}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );
    await screen.findByRole("dialog", { name: "Delete product?" });

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledWith(PRODUCT);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
