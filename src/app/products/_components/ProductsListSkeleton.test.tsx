import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductsListSkeleton } from "./ProductsListSkeleton";

describe("ProductsListSkeleton", () => {
  it("is a busy twelve-row list with one sr-only status and no visible text", () => {
    const { container } = render(<ProductsListSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent("Loading products...");
    expect(statuses[0]).toHaveClass("sr-only");

    const items = container.querySelectorAll("ul > li");
    expect(items).toHaveLength(12);
    items.forEach((item) => {
      expect(item).toHaveAttribute("aria-hidden", "true");
      expect(item).toHaveClass("h-24");
      expect(item).toHaveClass("md:h-16");
    });
  });

  it("renders twelve 234px cards in a responsive 1/2/3 column grid for card mode", () => {
    const { container } = render(<ProductsListSkeleton viewMode="cards" />);

    const list = container.querySelector("ul");
    expect(list).toHaveClass("grid-cols-1");
    expect(list).toHaveClass("md:grid-cols-2");
    expect(list).toHaveClass("lg:grid-cols-3");

    const items = container.querySelectorAll("ul > li");
    expect(items).toHaveLength(12);
    items.forEach((item) => {
      expect(item).toHaveClass("h-[234px]");
      expect(item).toHaveAttribute("aria-hidden", "true");
    });
    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
  });
});
