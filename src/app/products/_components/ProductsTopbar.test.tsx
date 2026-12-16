import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductsTopbar } from "./ProductsTopbar";

describe("ProductsTopbar", () => {
  it("renders the banner with the title, subtitle and brand", () => {
    render(<ProductsTopbar />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1, name: "Products" });
    expect(heading).toHaveClass("text-h3");
    expect(heading).toHaveClass("lg:text-h1");
    expect(screen.getByText("Product directory")).toBeInTheDocument();
    expect(screen.getByText("Stockroom")).toBeInTheDocument();
  });

  it("has no New product action and no other button", () => {
    render(<ProductsTopbar />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/new product/i)).not.toBeInTheDocument();
  });
});
