import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NewProductHeader } from "./NewProductHeader";

describe("NewProductHeader", () => {
  it("renders the Stockroom brand, the New product heading and the desktop subtitle", () => {
    render(<NewProductHeader />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    const brandWordmark = screen.getByText("Stockroom");
    expect(brandWordmark.parentElement).not.toHaveClass("hidden");
    const heading = screen.getByRole("heading", { level: 1, name: "New product" });
    expect(heading).toHaveClass("text-h1");
    const subtitle = screen.getByText("Draft saves automatically. Leave and come back any time.");
    expect(subtitle).toHaveClass("hidden");
    expect(subtitle).toHaveClass("lg:block");
  });

  it("uses the figma header offsets and shell and has no actions", () => {
    const { container } = render(<NewProductHeader />);

    const header = container.firstElementChild;
    expect(header).not.toBeNull();
    expect(header).toHaveClass("max-w-[1024px]");
    expect(header).toHaveClass("pt-4");
    expect(header).toHaveClass("md:pt-5");
    expect(header).toHaveClass("lg:pt-6");

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
