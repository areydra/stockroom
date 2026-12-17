import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NewProductRoute, { metadata } from "./page";

describe("NewProductRoute", () => {
  it("titles the route New product and renders the static wizard shell", () => {
    expect(metadata).toMatchObject({ title: "New product" });

    render(<NewProductRoute />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "New product" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("has no directory topbar, page link, button, cancel/close action, or premature skeleton", () => {
    render(<NewProductRoute />);

    expect(screen.queryByRole("heading", { name: "Products" })).not.toBeInTheDocument();
    expect(screen.queryByText("Product directory")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByText(/cancel/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/close/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Loading product draft…")).not.toBeInTheDocument();
  });
});
