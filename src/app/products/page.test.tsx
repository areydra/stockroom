import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ProductsPage, { metadata } from "./page";

describe("ProductsPage", () => {
  it("titles the route Products and renders the topbar with the directory", () => {
    expect(metadata).toMatchObject({ title: "Products" });

    render(<ProductsPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Products" })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
  });
});
