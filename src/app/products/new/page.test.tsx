import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeStore } from "@/store";

import NewProductRoute, { metadata } from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe("NewProductRoute", () => {
  it("titles the route New product and renders the wizard shell with one main", async () => {
    expect(metadata).toMatchObject({ title: "New product" });

    render(
      <Provider store={makeStore()}>
        <NewProductRoute />
      </Provider>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "New product" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(await screen.findByLabelText("Product title")).toBeInTheDocument();
  });

  it("has no directory topbar or Product directory copy", async () => {
    render(
      <Provider store={makeStore()}>
        <NewProductRoute />
      </Provider>,
    );

    await screen.findByLabelText("Product title");
    expect(screen.queryByRole("heading", { name: "Products" })).not.toBeInTheDocument();
    expect(screen.queryByText("Product directory")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });
});
