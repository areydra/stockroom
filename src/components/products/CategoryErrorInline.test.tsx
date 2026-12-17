import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CategoryErrorInline } from "./CategoryErrorInline";

describe("CategoryErrorInline", () => {
  it("renders the exact error copy with a Retry button that calls onRetry once", () => {
    const onRetry = vi.fn();
    render(<CategoryErrorInline onRetry={onRetry} />);

    expect(screen.getByText("Couldn't load categories")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Retry" });
    fireEvent.click(retry);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
