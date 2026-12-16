import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ProductsError from "./error";

describe("products route error boundary", () => {
  it("announces the error, focuses the heading and resets from Try again", () => {
    const reset = vi.fn();
    render(
      <ProductsError
        error={new Error("render failed")}
        reset={reset}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1, name: "Something went wrong" });
    expect(heading).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
