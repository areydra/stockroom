import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProductsToastViewport } from "./ProductsToastViewport";

const toast = {
  id: 1,
  tone: "error" as const,
  title: "Couldn't update product",
  body: "Rolled back to the previous values.",
  actionLabel: "Retry",
  onAction: vi.fn(),
};

describe("ProductsToastViewport", () => {
  it("renders nothing when the queue is empty", () => {
    const { container } = render(
      <ProductsToastViewport
        toast={null}
        onPause={vi.fn()}
        onResume={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows an error toast in role=alert and pauses on hover/focus", () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    render(
      <ProductsToastViewport
        toast={toast}
        onPause={onPause}
        onResume={onResume}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Couldn't update product");
    expect(alert).toHaveTextContent("Rolled back to the previous values.");
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
    fireEvent.mouseEnter(alert);
    fireEvent.focus(screen.getByRole("button", { name: "Retry" }));
    expect(onPause).toHaveBeenCalled();
    fireEvent.mouseLeave(alert);
    fireEvent.blur(screen.getByRole("button", { name: "Retry" }));
    expect(onResume).toHaveBeenCalled();
  });

  it("shows a success toast in role=status and a disabled retry when pending", () => {
    render(
      <ProductsToastViewport
        toast={{ ...toast, tone: "success", actionDisabled: true }}
        onPause={vi.fn()}
        onResume={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't update product");
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
  });
});
