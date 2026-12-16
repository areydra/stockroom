import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductsDirectory } from "./ProductsDirectory";

describe("ProductsDirectory", () => {
  it("renders the directory skeleton inside a main landmark", () => {
    render(<ProductsDirectory />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
  });
});
