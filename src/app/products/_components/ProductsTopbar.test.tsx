import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductsTopbar } from "./ProductsTopbar";

describe("ProductsTopbar", () => {
  it("renders the banner with the brand, title and subtitle", () => {
    render(<ProductsTopbar />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1, name: "Products" });
    expect(heading).toHaveClass("text-h3");
    expect(heading).toHaveClass("lg:text-h1");
    expect(screen.getByText("Product directory")).toBeInTheDocument();
    expect(screen.getByText("Stockroom")).toBeInTheDocument();
  });

  it("keeps the brand row and truncatable subtitle visible at every breakpoint", () => {
    render(<ProductsTopbar />);

    const brandRow = screen.getByText("Stockroom").parentElement;
    expect(brandRow).not.toHaveClass("hidden");
    const subtitle = screen.getByText("Product directory");
    expect(subtitle).not.toHaveClass("hidden");
    expect(subtitle).toHaveClass("truncate");
  });

  it("renders the compact primary New product link to /products/new with a hidden Plus icon", () => {
    render(<ProductsTopbar />);

    const link = screen.getByRole("link", { name: "New product" });
    expect(link).toHaveAttribute("href", "/products/new");
    expect(link).toHaveClass("bg-ink-950");
    expect(link).toHaveClass("h-9");
    expect(link).toHaveClass("w-[132px]");
    expect(link).toHaveTextContent("New product");
    const icon = link.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("has no button element and exactly one page-level link", () => {
    render(<ProductsTopbar />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("lays out a flex row inside the 1024 shell with the wide button offset", () => {
    render(<ProductsTopbar />);

    const header = screen.getByRole("banner");
    const shell = header.firstElementChild;
    expect(shell).not.toBeNull();
    expect(shell).toHaveClass("max-w-[1024px]");
    expect(shell).toHaveClass("items-center");
    expect(shell).toHaveClass("justify-between");

    const link = screen.getByRole("link", { name: "New product" });
    expect(link).toHaveClass("lg:mt-[39px]");
  });
});
