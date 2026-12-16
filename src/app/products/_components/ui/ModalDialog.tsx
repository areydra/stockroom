"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type ModalDialogProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export function ModalDialog({
  open,
  onClose,
  labelledBy,
  children,
  className,
  contentClassName,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(
    function syncDialogOpen() {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (open && !dialog.open) {
        dialog.showModal();
      } else if (!open && dialog.open) {
        dialog.close();
      }
    },
    [open],
  );

  useEffect(
    function bindDialogEvents() {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const handleCancel = (event: Event) => {
        event.preventDefault();
        onClose();
      };
      const handleClose = () => {
        if (open) onClose();
      };
      dialog.addEventListener("cancel", handleCancel);
      dialog.addEventListener("close", handleClose);
      return () => {
        dialog.removeEventListener("cancel", handleCancel);
        dialog.removeEventListener("close", handleClose);
      };
    },
    [open, onClose],
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-full w-full max-w-full border-0 bg-white p-0 text-ink-950 shadow-lg backdrop:bg-ink-950/40",
        "md:inset-0 md:m-auto md:h-auto md:max-h-[90vh] md:w-[min(1024px,calc(100vw-48px))] md:rounded-24",
        className,
      )}
    >
      <div className={cn("h-full overflow-y-auto md:h-auto", contentClassName)}>{children}</div>
    </dialog>
  );
}
