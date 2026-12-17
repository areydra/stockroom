import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Icon } from "@/components/Icon";

import { ButtonLink } from "./ButtonLink";

describe("ButtonLink", () => {
  it("renders a real link with the accessible name and href", () => {
    render(<ButtonLink href="/products/new">New product</ButtonLink>);

    const link = screen.getByRole("link", { name: "New product" });

    expect(link).toHaveAttribute("href", "/products/new");
  });

  it("uses the button visual classes, including compact height and focus ring", () => {
    render(
      <ButtonLink
        href="/products/new"
        size="compact"
      >
        New product
      </ButtonLink>,
    );

    const link = screen.getByRole("link", { name: "New product" });

    expect(link.className).toContain("bg-ink-950");
    expect(link.className).toContain("h-9");
    expect(link.className).toContain("focus-visible:ring-2");
    expect(link).not.toHaveAttribute("type");
  });

  it("keeps decorative icons out of the accessible name", () => {
    render(
      <ButtonLink
        href="/products/new"
        size="compact"
      >
        <Icon
          name="plus"
          className="size-4"
        />
        New product
      </ButtonLink>,
    );

    expect(screen.getByRole("link", { name: "New product" })).toBeInTheDocument();
  });

  it("merges a custom className and forwards link props", () => {
    render(
      <ButtonLink
        href="/products/new"
        aria-label="New product"
        className="w-[132px]"
      >
        +
      </ButtonLink>,
    );

    const link = screen.getByRole("link", { name: "New product" });

    expect(link).toHaveAttribute("href", "/products/new");
    expect(link.className).toContain("w-[132px]");
  });
});
