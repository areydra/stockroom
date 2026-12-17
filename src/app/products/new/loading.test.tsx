import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NewProductLoading from "./loading";

describe("NewProductLoading", () => {
  it("renders the real header and the shared skeleton inside the same aria-busy main", () => {
    render(<NewProductLoading />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "New product" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading product draft…");
    expect(screen.getByText("Product title")).toBeInTheDocument();
    expect(screen.getByText("Pricing & stock")).toBeInTheDocument();
    expect(screen.getByText("Continue")).toBeInTheDocument();

    expect(screen.queryByRole("heading", { name: "Products" })).not.toBeInTheDocument();
    expect(screen.queryByText("Product directory")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
