import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductWizardStepper } from "./ProductWizardStepper";

describe("ProductWizardStepper", () => {
  it("marks completed, current, and later steps in the desktop edit stepper", () => {
    render(
      <ProductWizardStepper
        currentStep={2}
        mode="edit"
      />,
    );
    const list = screen.getByRole("list", { name: "Edit steps" });
    const items = within(list).getAllByRole("listitem");

    expect(items).toHaveLength(4);
    expect(items.map((item) => item.textContent)).toEqual([
      "Basic info",
      "Pricing & stock",
      "Shipping",
      "Review",
    ]);
    expect(items[0]).toHaveAttribute("data-step-state", "completed");
    expect(items[1]).toHaveAttribute("data-step-state", "current");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[2]).toHaveAttribute("data-step-state", "later");
    expect(items[3]).toHaveAttribute("data-step-state", "later");
  });

  it("labels the create stepper as Product steps", () => {
    render(
      <ProductWizardStepper
        currentStep={1}
        mode="create"
      />,
    );

    expect(screen.getByRole("list", { name: "Product steps" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Edit steps" })).not.toBeInTheDocument();
  });

  it("renders the compact phone progress indicator", () => {
    render(
      <ProductWizardStepper
        currentStep={3}
        mode="edit"
      />,
    );
    const label = screen.getByText("Step 3 of 4");
    expect(label).toBeInTheDocument();
    expect(label.parentElement?.textContent).toContain("Shipping");
  });
});
