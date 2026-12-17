import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NewProductPageSkeleton } from "./NewProductPageSkeleton";

describe("NewProductPageSkeleton", () => {
  it("announces one loading status and renders no images, icons or interactive controls", () => {
    const { container } = render(
      <main aria-busy="true">
        <NewProductPageSkeleton />
      </main>,
    );

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent("Loading product draft…");
    expect(statuses[0]).toHaveClass("sr-only");
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(container.querySelector("input, textarea, select")).toBeNull();
  });

  it("mirrors the stepper with real labels and skeleton circles and compact bar", () => {
    render(
      <main>
        <NewProductPageSkeleton />
      </main>,
    );

    const stepper = screen.getByRole("list", { name: "Product steps" });
    const items = within(stepper).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items.map((item) => item.textContent)).toEqual([
      "Basic info",
      "Pricing & stock",
      "Shipping",
      "Review",
    ]);
    for (const item of items) {
      expect(item).toHaveClass("flex");
      expect(item).toHaveClass("min-w-0");
      expect(item).toHaveClass("flex-1");
      expect(item).toHaveClass("items-center");
      expect(item).toHaveClass("gap-3");
      const circle = item.firstElementChild;
      expect(circle).toHaveAttribute("aria-hidden", "true");
      expect(circle).toHaveClass("size-7");
      expect(circle).toHaveClass("shrink-0");
      expect(circle).toHaveClass("rounded-pill");
    }

    const compactStep = screen.getByText("Step 1 of 4");
    expect(compactStep).toHaveAttribute("aria-hidden", "true");
    expect(compactStep).toHaveClass("text-label");
    const compactLabels = screen.getAllByText("Basic info");
    expect(compactLabels).toHaveLength(2);
    expect(compactLabels.some((label) => label.getAttribute("aria-hidden") === "true")).toBe(true);

    const track = compactStep.parentElement?.nextElementSibling;
    expect(track).not.toBeUndefined();
    expect(track).toHaveClass("h-1");
    expect(track).toHaveClass("w-full");
    expect(track).toHaveClass("rounded-pill");
    expect(track).toHaveClass("bg-warm-200");
    const fill = track?.firstElementChild;
    expect(fill).toHaveAttribute("aria-hidden", "true");
    expect(fill).toHaveClass("h-full");
    expect(fill).toHaveClass("w-1/4");
  });

  it("copies the real Step 1 card and field wrappers with real labels and hints", () => {
    const { container } = render(
      <main>
        <NewProductPageSkeleton />
      </main>,
    );

    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    expect(form).toHaveClass("mt-4");
    expect(form).toHaveClass("md:mt-5");
    expect(form).toHaveClass("lg:mt-4");

    const card = form?.firstElementChild;
    expect(card).toHaveClass("rounded-16");
    expect(card).toHaveClass("border");
    expect(card).toHaveClass("border-warm-200");
    expect(card).toHaveClass("bg-white");
    expect(card).toHaveClass("p-4");
    expect(card).toHaveClass("md:p-6");

    const grid = card?.firstElementChild;
    expect(grid).toHaveClass("grid");
    expect(grid).toHaveClass("gap-x-6");
    expect(grid).toHaveClass("gap-y-4");
    expect(grid).toHaveClass("md:grid-cols-2");
    const fields = Array.from(grid?.children ?? []);
    expect(fields).toHaveLength(4);
    expect(fields[0]).toHaveClass("md:col-span-2");
    expect(fields[1]).not.toHaveClass("md:col-span-2");
    expect(fields[2]).not.toHaveClass("md:col-span-2");
    expect(fields[3]).toHaveClass("md:col-span-2");
    for (const field of fields) {
      expect(field).toHaveClass("flex");
      expect(field).toHaveClass("flex-col");
      expect(field).toHaveClass("gap-1.5");
    }

    const titleLabel = screen.getByText("Product title");
    expect(titleLabel.tagName).toBe("LABEL");
    expect(titleLabel).toHaveClass("text-label");
    expect(titleLabel).not.toHaveAttribute("aria-hidden");
    const brandLabel = screen.getByText("Brand");
    expect(brandLabel.tagName).toBe("LABEL");
    const categoryLabel = screen.getByText("Category");
    expect(categoryLabel.tagName).toBe("LABEL");
    const descriptionLabel = screen.getByText("Description");
    expect(descriptionLabel.tagName).toBe("LABEL");

    expect(screen.getByText("3–100 characters")).not.toHaveAttribute("aria-hidden");
    expect(screen.getByText("Minimum 20 characters")).not.toHaveAttribute("aria-hidden");

    const controlPlaceholders = card?.querySelectorAll(".h-11.w-full.rounded-12") ?? [];
    expect(controlPlaceholders).toHaveLength(3);
    for (const placeholder of controlPlaceholders) {
      expect(placeholder).toHaveAttribute("aria-hidden", "true");
      expect(placeholder).toHaveClass("animate-pulse");
    }
    const descriptionPlaceholder = container.querySelector(".h-\\[84px\\].w-full.rounded-12");
    expect(descriptionPlaceholder).not.toBeNull();
    expect(descriptionPlaceholder).toHaveAttribute("aria-hidden", "true");
  });

  it("copies the action row with a sized Continue skeleton button", () => {
    const { container } = render(
      <main>
        <NewProductPageSkeleton />
      </main>,
    );

    const form = container.querySelector("form");
    const actions = form?.children[1];
    expect(actions).toHaveClass("mt-4");
    expect(actions).toHaveClass("md:mt-5");
    const row = actions?.firstElementChild;
    expect(row).toHaveClass("flex");
    expect(row).toHaveClass("flex-col-reverse");
    expect(row).toHaveClass("gap-4");
    expect(row).toHaveClass("md:flex-row");
    expect(row).toHaveClass("md:justify-end");
    expect(row).toHaveClass("md:gap-3");

    const button = screen.getByText("Continue");
    expect(button).toHaveAttribute("aria-hidden", "true");
    expect(button).toHaveClass("h-11");
    expect(button).toHaveClass("w-full");
    expect(button).toHaveClass("text-small");
    expect(button).toHaveClass("font-semibold");
    expect(button).toHaveClass("md:w-[148px]");
    expect(button).toHaveClass("text-transparent");
    expect(button).toHaveClass("animate-pulse");
  });
});
