import { fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { makeStore } from "@/store";

import { ProductsPagination } from "./ProductsPagination";

type RenderOptions = {
  page: number;
  total: number;
  disabled?: boolean;
};

function renderPagination(options: RenderOptions, store = makeStore()) {
  render(
    <Provider store={store}>
      <ProductsPagination {...options} />
    </Provider>,
  );
  const nav = screen.getByRole("navigation", { name: "Pagination" });
  const desktop = nav.querySelector('[data-slot="pagination-desktop"]') as HTMLElement;
  const compact = nav.querySelector('[data-slot="pagination-compact"]') as HTMLElement;
  return { store, desktop, compact };
}

describe("ProductsPagination", () => {
  it("shows the range, active page, first window and arrow states on page 1 of 17", () => {
    const { desktop } = renderPagination({ page: 1, total: 194 });
    const d = within(desktop);

    expect(screen.getByText("1–12 of 194")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(d.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(d.getByRole("button", { name: "3" })).toBeInTheDocument();
    expect(d.getByRole("button", { name: "17" })).toBeInTheDocument();
    expect(d.queryByRole("button", { name: "4" })).toBeNull();
    expect(d.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  it("shows the adaptive window with ellipses on page 5 of 17", () => {
    const { desktop } = renderPagination({ page: 5, total: 194 });
    const d = within(desktop);

    expect(screen.getByText("49–60 of 194")).toBeInTheDocument();
    for (const page of [1, 4, 5, 6, 17]) {
      expect(d.getByRole("button", { name: String(page) })).toBeInTheDocument();
    }
    expect(d.queryByRole("button", { name: "2" })).toBeNull();
    expect(d.queryByRole("button", { name: "3" })).toBeNull();
    expect(d.getByRole("button", { name: "5" })).toHaveAttribute("aria-current", "page");
    expect(d.getAllByText("…")).toHaveLength(2);
  });

  it("disables Next on the last page", () => {
    const { desktop } = renderPagination({ page: 17, total: 194 });
    const d = within(desktop);

    expect(d.getByRole("button", { name: "Previous page" })).toBeEnabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "17" })).toHaveAttribute("aria-current", "page");
  });

  it("disables both arrows and uses single-page mode when there is one page", () => {
    const { desktop } = renderPagination({ page: 1, total: 5 });
    const d = within(desktop);

    expect(screen.getByText("1–5 of 5")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(d.queryByRole("button", { name: "2" })).toBeNull();
  });

  it("shows 0-0 of 0 and disabled controls for an empty total", () => {
    const { desktop } = renderPagination({ page: 1, total: 0 });
    const d = within(desktop);

    expect(screen.getByText("0–0 of 0")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "1" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("disables all controls when disabled is set while keeping the current page", () => {
    const { desktop } = renderPagination({ page: 2, total: 194, disabled: true });
    const d = within(desktop);

    expect(screen.getByText("13–24 of 194")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
    expect(d.getByRole("button", { name: "2" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(d.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });

  it("dispatches setPage when an enabled page button is pressed", () => {
    const { desktop, store } = renderPagination({ page: 1, total: 194 });

    fireEvent.click(within(desktop).getByRole("button", { name: "2" }));
    expect(store.getState().filters.page).toBe(2);
  });

  it("does not dispatch when controls are disabled", () => {
    const { desktop, store } = renderPagination({ page: 1, total: 194, disabled: true });

    fireEvent.click(within(desktop).getByRole("button", { name: "2" }));
    expect(store.getState().filters.page).toBe(1);
  });

  it("uses the compact window with 44px targets on phone", () => {
    const { compact } = renderPagination({ page: 6, total: 194 });
    const c = within(compact);

    expect(c.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(c.getByRole("button", { name: "6" })).toBeInTheDocument();
    expect(c.getByRole("button", { name: "17" })).toBeInTheDocument();
    expect(c.queryByRole("button", { name: "5" })).toBeNull();
    expect(c.getByRole("button", { name: "6" })).toHaveClass("size-11");
    expect(c.getByRole("button", { name: "Previous page" })).toBeInTheDocument();
    expect(c.getByRole("button", { name: "Next page" })).toBeInTheDocument();
  });
});
