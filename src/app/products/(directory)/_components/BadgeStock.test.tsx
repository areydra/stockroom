import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BadgeStock } from "./BadgeStock";

describe("BadgeStock", () => {
  it("maps the API availability status to label and tone", () => {
    const { rerender } = render(<BadgeStock status="In Stock" />);
    expect(screen.getByText("In stock")).toHaveClass("bg-green-100", "text-green-500");

    rerender(<BadgeStock status="Low Stock" />);
    expect(screen.getByText("Low stock")).toHaveClass("bg-amber-100", "text-amber-500");

    rerender(<BadgeStock status="Out of Stock" />);
    expect(screen.getByText("Out of stock")).toHaveClass("bg-red-100", "text-red-500");
  });

  it("shows a neutral status unknown badge for missing or unknown status", () => {
    render(<BadgeStock status={null} />);
    expect(screen.getByText("Status unknown")).toHaveClass("bg-warm-50", "text-ink-500");
  });

  it("shows a neutral Saving badge while saving", () => {
    render(
      <BadgeStock
        status="In Stock"
        saving
      />,
    );
    expect(screen.getByText("Saving…")).toHaveClass("bg-warm-50", "text-ink-500");
  });
});
