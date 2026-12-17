import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EditProductStepper } from "./EditProductStepper";

describe("EditProductStepper", () => {
  it("marks completed, current, and later steps in the desktop stepper", () => {
    render(<EditProductStepper currentStep={2} />);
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

  it("renders the compact phone progress indicator", () => {
    render(<EditProductStepper currentStep={3} />);
    const label = screen.getByText("Step 3 of 4");
    expect(label).toBeInTheDocument();
    expect(label.parentElement?.textContent).toContain("Shipping");
  });
});
