import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FieldInput } from "./FieldInput";

describe("FieldInput", () => {
  it("ties the label and hint to the input", () => {
    render(
      <FieldInput
        id="title"
        label="Product title"
        hint="3-100 characters"
      />,
    );

    const input = screen.getByLabelText("Product title");
    expect(input).toHaveAccessibleDescription("3-100 characters");
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("marks the field invalid and links the error copy when validation fails", () => {
    render(
      <FieldInput
        id="title"
        label="Product title"
        error="Title is required"
      />,
    );

    const input = screen.getByLabelText("Product title");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Title is required");
  });
});
