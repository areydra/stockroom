import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FieldCheckbox } from "./FieldCheckbox";

describe("FieldCheckbox", () => {
  it("renders a square checkbox with a centered icon and aligned hint", () => {
    render(
      <FieldCheckbox
        id="fragile"
        label="Requires special fragile handling"
        hint="Hazardous declaration and shipping notes become mandatory"
      />,
    );

    const input = screen.getByLabelText("Requires special fragile handling");
    expect(input).toHaveClass("size-5", "shrink-0", "rounded-8");

    fireEvent.click(input);
    expect(input).toBeChecked();

    const icon = input.parentElement?.querySelector("svg");
    expect(icon).toHaveClass("absolute");
    expect(icon).toHaveClass("opacity-0", "peer-checked:opacity-100");

    const label = screen.getByText("Requires special fragile handling");
    const hint = screen.getByText("Hazardous declaration and shipping notes become mandatory");
    expect(label.parentElement).toContainElement(hint);
  });
});
