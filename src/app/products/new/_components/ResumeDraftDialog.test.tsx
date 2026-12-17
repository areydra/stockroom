import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ResumeDraftDialog } from "./ResumeDraftDialog";

describe("ResumeDraftDialog", () => {
  it("renders the native resume dialog with title, body and the two labelled buttons", () => {
    render(
      <ResumeDraftDialog
        draftTitle="Oak desk lamp"
        onResume={() => undefined}
        onDiscard={() => undefined}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Resume saved product draft?" });
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-describedby", "resume-draft-description");
    expect(dialog).toHaveClass("h-[188px]");
    expect(dialog).toHaveClass("w-[342px]");
    expect(dialog).toHaveClass("max-w-[calc(100vw-32px)]");
    expect(dialog).toHaveClass("rounded-24");
    expect(dialog).toHaveClass("shadow-lg");
    expect(dialog).toHaveClass("backdrop:bg-ink-950/40");

    expect(
      screen.getByRole("heading", { name: "Resume saved product draft?" }),
    ).toBeInTheDocument();
    const body = screen.getByText(
      "You have an unfinished draft for Oak desk lamp. Continue where you left off?",
    );
    expect(body).toHaveAttribute("id", "resume-draft-description");

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Discard", "Resume"]);
    const discardButton = screen.getByRole("button", { name: "Discard" });
    const resumeButton = screen.getByRole("button", { name: "Resume" });
    expect(discardButton).toHaveClass("bg-transparent");
    expect(resumeButton).toHaveClass("bg-ink-950");
    expect(discardButton.parentElement).toHaveClass("grid-cols-2");
    expect(discardButton.parentElement).toHaveClass("gap-2");
  });

  it("shows the Untitled product fallback title and has no close control", () => {
    render(
      <ResumeDraftDialog
        draftTitle="Untitled product"
        onResume={() => undefined}
        onDiscard={() => undefined}
      />,
    );

    expect(
      screen.getByText(
        "You have an unfinished draft for Untitled product. Continue where you left off?",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /close/i })).not.toBeInTheDocument();
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("focuses Resume initially", () => {
    render(
      <ResumeDraftDialog
        draftTitle="Desk lamp"
        onResume={() => undefined}
        onDiscard={() => undefined}
      />,
    );

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Resume" }));
  });

  it("calls onResume and onDiscard only from their buttons", () => {
    const onResume = vi.fn();
    const onDiscard = vi.fn();
    render(
      <ResumeDraftDialog
        draftTitle="Desk lamp"
        onResume={onResume}
        onDiscard={onDiscard}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("keeps the dialog open on Escape, cancel events and backdrop clicks", () => {
    const onResume = vi.fn();
    const onDiscard = vi.fn();
    const { container } = render(
      <ResumeDraftDialog
        draftTitle="Desk lamp"
        onResume={onResume}
        onDiscard={onDiscard}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "Resume saved product draft?" });

    fireEvent.keyDown(dialog, { key: "Escape" });
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    fireEvent.click(dialog);

    expect(screen.getByRole("dialog", { name: "Resume saved product draft?" })).toBe(dialog);
    expect(dialog).toHaveAttribute("open");
    expect(onResume).not.toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();
    expect(container.firstElementChild).toBe(dialog);
  });

  it("removes dialog listeners on unmount", () => {
    const { unmount } = render(
      <ResumeDraftDialog
        draftTitle="Desk lamp"
        onResume={() => undefined}
        onDiscard={() => undefined}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "Resume saved product draft?" });
    const removeSpy = vi.spyOn(dialog, "removeEventListener");

    unmount();

    expect(removeSpy).toHaveBeenCalledWith("cancel", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("click", expect.any(Function));
  });
});
