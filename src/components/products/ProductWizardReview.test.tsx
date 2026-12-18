import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";

import { ProductWizardReview } from "./ProductWizardReview";

const VALUES: ProductWizardFormValues = {
  title: "Essence Mascara Lash Princess",
  brand: "Essence",
  category: "beauty",
  description: "A long enough product description for validation.",
  price: "9.99",
  stock: "99",
  discount: "10",
  variations: [
    { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" },
    { color: "Blue", size: "L", sku: "SKU-BLU-1002", extraPrice: "" },
  ],
  weight: "1",
  width: "10",
  height: "20",
  depth: "30",
  requiresSpecialHandling: false,
  hazardousMaterialDisclaimer: false,
  specialShippingNotes: "",
};

describe("ProductWizardReview", () => {
  it("keeps the shared Edit headings and gives each Edit button a distinct accessible name", () => {
    const onEditStep = vi.fn();
    render(
      <ProductWizardReview
        values={VALUES}
        categoryLabel="Beauty"
        onEditStep={onEditStep}
      />,
    );

    expect(screen.getByRole("heading", { name: "1 - Basic information" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 - Pricing & variations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3 - Shipping & supplier" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit basic information" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit pricing and variations" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit shipping" }));

    expect(onEditStep.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("renders review values, the variations list, and No variations for an empty list", () => {
    render(
      <ProductWizardReview
        values={VALUES}
        categoryLabel="Beauty"
        onEditStep={vi.fn()}
      />,
    );

    expect(screen.getByText("Beauty")).toBeInTheDocument();
    expect(screen.getByText("$9.99")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getByText("Variation")).toBeInTheDocument();
    expect(screen.getByText("Red / M")).toBeInTheDocument();
    expect(screen.getByText("SKU-RED-1001")).toBeInTheDocument();
    expect(screen.getByText("$2.00")).toBeInTheDocument();
    expect(screen.getByText("Fragile handling")).toBeInTheDocument();
    expect(screen.queryByText("Hazardous material disclaimer")).not.toBeInTheDocument();

    render(
      <ProductWizardReview
        values={{ ...VALUES, variations: [] }}
        categoryLabel="Beauty"
        onEditStep={vi.fn()}
      />,
    );
    expect(screen.getByText("No variations")).toBeInTheDocument();
  });

  it("renders hazardous and notes rows only when fragile handling is on", () => {
    render(
      <ProductWizardReview
        values={{
          ...VALUES,
          requiresSpecialHandling: true,
          hazardousMaterialDisclaimer: true,
          specialShippingNotes: "Handle with care.",
        }}
        categoryLabel="Beauty"
        onEditStep={vi.fn()}
      />,
    );

    expect(screen.getByText("Hazardous material disclaimer")).toBeInTheDocument();
    expect(screen.getByText("Checked")).toBeInTheDocument();
    expect(screen.getByText("Special shipping notes")).toBeInTheDocument();
    expect(screen.getByText("Handle with care.")).toBeInTheDocument();
  });

  it("renders every review value without Edit buttons when no onEditStep is provided", () => {
    render(
      <ProductWizardReview
        values={VALUES}
        categoryLabel="Beauty"
      />,
    );

    expect(screen.getByRole("heading", { name: "1 - Basic information" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 - Pricing & variations" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3 - Shipping & supplier" })).toBeInTheDocument();
    expect(screen.getByText("Essence Mascara Lash Princess")).toBeInTheDocument();
    expect(screen.getByText("$9.99")).toBeInTheDocument();
    expect(screen.getByText("Red / M")).toBeInTheDocument();
    expect(screen.getByText("SKU-RED-1001")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit basic information" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit pricing and variations" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit shipping" })).not.toBeInTheDocument();
  });
});
