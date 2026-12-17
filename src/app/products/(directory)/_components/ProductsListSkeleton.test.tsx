import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductsListSkeleton } from "./ProductsListSkeleton";

describe("ProductsListSkeleton", () => {
  it("mirrors the table scene with a real thead, twelve desktop rows and twelve phone rows", () => {
    const { container } = render(<ProductsListSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent("Loading products...");
    expect(statuses[0]).toHaveClass("sr-only");

    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    expect(
      within(table as HTMLElement).getByRole("columnheader", { name: "Product" }),
    ).toBeInTheDocument();

    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(12);
    rows.forEach((row) => {
      expect(row).toHaveAttribute("aria-hidden", "true");
      expect(row).toHaveClass("h-16");
      expect(row.querySelectorAll("td")).toHaveLength(6);
    });

    const phoneRows = container.querySelectorAll('ul[aria-label="Products"] > li');
    expect(phoneRows).toHaveLength(12);
    phoneRows.forEach((row) => {
      expect(row).toHaveAttribute("aria-hidden", "true");
      expect(row).toHaveClass("h-24");
    });

    expect(container.querySelector("img")).toBeNull();
  });

  it("renders twelve 234px cards in the real responsive grid for card mode", () => {
    const { container } = render(<ProductsListSkeleton viewMode="cards" />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");

    const list = container.querySelector("ul");
    expect(list).toHaveClass("grid");
    expect(list).toHaveClass("grid-cols-1");
    expect(list).toHaveClass("md:grid-cols-2");
    expect(list).toHaveClass("lg:grid-cols-3");

    const cards = container.querySelectorAll("ul > li");
    expect(cards).toHaveLength(12);
    cards.forEach((card) => {
      expect(card).toHaveAttribute("aria-hidden", "true");
      expect(card).toHaveClass("min-h-[234px]");
      expect(card).toHaveClass("rounded-16");
      expect(card).toHaveClass("p-4");
      expect(card.querySelector(".bg-skeleton")).not.toBeNull();
    });

    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
  });

  it("uses only skeletons with aria-hidden, animate-pulse and text-transparent", () => {
    const { container } = render(<ProductsListSkeleton viewMode="cards" />);

    const visuals = Array.from(container.querySelectorAll(".bg-skeleton"));
    expect(visuals.length).toBeGreaterThan(0);

    visuals.forEach((visual) => {
      expect(visual).toHaveAttribute("aria-hidden", "true");
      expect(visual.className).toContain("animate-pulse");
      if ((visual.textContent ?? "").trim().length > 0) {
        expect(visual.className).toContain("text-transparent");
      }
    });
  });
});
