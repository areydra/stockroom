"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/Button";

export type ResumeDraftDialogProps = {
  draftTitle: string;
  onResume: () => void;
  onDiscard: () => void;
};

export function ResumeDraftDialog({ draftTitle, onResume, onDiscard }: ResumeDraftDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(function showResumeDialog() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    resumeRef.current?.focus();
  }, []);

  useEffect(function preventDialogDismissal() {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleCancel(event: Event) {
      event.preventDefault();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
      }
    }

    function handleBackdropClick(event: MouseEvent) {
      if (event.target === event.currentTarget) {
        event.preventDefault();
      }
    }

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("keydown", handleKeyDown);
    dialog.addEventListener("click", handleBackdropClick);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("keydown", handleKeyDown);
      dialog.removeEventListener("click", handleBackdropClick);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="resume-draft-title"
      aria-describedby="resume-draft-description"
      className="fixed inset-0 m-auto h-[188px] max-h-none w-[342px] max-w-[calc(100vw-32px)] rounded-24 border-0 bg-white p-0 text-ink-950 shadow-lg backdrop:bg-ink-950/40"
    >
      <div className="flex h-full flex-col p-6">
        <h2
          id="resume-draft-title"
          className="text-h3 text-ink-950"
        >
          Resume saved product draft?
        </h2>
        <p
          id="resume-draft-description"
          className="mt-2 text-small text-ink-500"
        >
          {`You have an unfinished draft for ${draftTitle}. Continue where you left off?`}
        </p>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button
            variant="quiet"
            onClick={onDiscard}
          >
            Discard
          </Button>
          <Button
            ref={resumeRef}
            variant="primary"
            onClick={onResume}
          >
            Resume
          </Button>
        </div>
      </div>
    </dialog>
  );
}
