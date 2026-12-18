import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Product } from "@/types/product.types";

import { ProductActions } from "./ProductActions";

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

describe("ProductActions", () => {
  it("renders preview, edit and delete in eye → pencil → trash order and passes the product and trigger", () => {
    const onPreview = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <ProductActions
        product={PRODUCT}
        onPreview={onPreview}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    const preview = screen.getByRole("button", {
      name: "View Essence Mascara Lash Princess",
    });
    const edit = screen.getByRole("button", { name: "Edit Essence Mascara Lash Princess" });
    const remove = screen.getByRole("button", {
      name: "Delete Essence Mascara Lash Princess",
    });
    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "View Essence Mascara Lash Princess",
      "Edit Essence Mascara Lash Princess",
      "Delete Essence Mascara Lash Princess",
    ]);
    expect(preview).toHaveAttribute("type", "button");
    expect(edit).toHaveAttribute("type", "button");
    expect(remove).toHaveAttribute("type", "button");

    fireEvent.click(preview);
    expect(onPreview).toHaveBeenCalledWith(PRODUCT, preview);
    expect(onEdit).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(edit);
    expect(onEdit).toHaveBeenCalledWith(PRODUCT, edit);

    fireEvent.click(remove);
    expect(onDelete).toHaveBeenCalledWith(PRODUCT, remove);
  });

  it("disables all actions while the product mutation is pending", () => {
    render(
      <ProductActions
        product={PRODUCT}
        onPreview={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        disabled
      />,
    );
    expect(
      screen.getByRole("button", { name: "View Essence Mascara Lash Princess" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Edit Essence Mascara Lash Princess" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Delete Essence Mascara Lash Princess" }),
    ).toBeDisabled();
  });
});
