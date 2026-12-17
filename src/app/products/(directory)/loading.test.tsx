import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ProductsLoading from "./loading";

describe("ProductsLoading", () => {
  it("shows the real topbar, a twelve-item skeleton and a disabled pager shell", () => {
    const { container } = render(<ProductsLoading />);

    expect(screen.getByRole("heading", { level: 1, name: "Products" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(container.querySelectorAll("ul > li")).toHaveLength(12);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
