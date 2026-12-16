import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ModalDialog } from "./ModalDialog";

describe("ModalDialog", () => {
  it("labels the dialog by its heading and opens it modally", () => {
    const onClose = vi.fn();
    render(
      <ModalDialog
        open
        onClose={onClose}
        labelledBy="delete-title"
      >
        <h2 id="delete-title">Delete product?</h2>
      </ModalDialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Delete product?" });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("open");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose when the browser cancels the dialog (Escape)", () => {
    const onClose = vi.fn();
    render(
      <ModalDialog
        open
        onClose={onClose}
        labelledBy="dialog-title"
      >
        <h2 id="dialog-title">Edit product</h2>
      </ModalDialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Edit product" });
    const cancelEvent = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancelEvent);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose when the dialog closes because the parent asked for it", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ModalDialog
        open
        onClose={onClose}
        labelledBy="dialog-title"
      >
        <h2 id="dialog-title">Edit product</h2>
      </ModalDialog>,
    );

    rerender(
      <ModalDialog
        open={false}
        onClose={onClose}
        labelledBy="dialog-title"
      >
        <h2 id="dialog-title">Edit product</h2>
      </ModalDialog>,
    );

    expect(onClose).not.toHaveBeenCalled();
  });
});
