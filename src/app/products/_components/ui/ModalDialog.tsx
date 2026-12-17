"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type ModalDialogProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  style?: CSSProperties;
  dialogState?: "open" | "closing";
  onAnimationEnd?: () => void;
};

export function ModalDialog({
  open,
  onClose,
  labelledBy,
  children,
  className,
  contentClassName,
  style,
  dialogState,
  onAnimationEnd,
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
    function lockPageScroll() {
      if (!open) return;
      const html = document.documentElement;
      const body = document.body;
      const previousHtmlOverflow = html.style.overflow;
      const previousBodyOverflow = body.style.overflow;
      const previousHtmlOverscroll = html.style.overscrollBehavior;
      const previousBodyOverscroll = body.style.overscrollBehavior;
      const previousBodyPaddingRight = body.style.paddingRight;
      const scrollbarWidth = html.clientWidth > 0 ? window.innerWidth - html.clientWidth : 0;

      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      html.style.overscrollBehavior = "none";
      body.style.overscrollBehavior = "none";
      if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

      return () => {
        html.style.overflow = previousHtmlOverflow;
        body.style.overflow = previousBodyOverflow;
        html.style.overscrollBehavior = previousHtmlOverscroll;
        body.style.overscrollBehavior = previousBodyOverscroll;
        body.style.paddingRight = previousBodyPaddingRight;
      };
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
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      };
      function handleAnimationEnd() {
        onAnimationEnd?.();
      }
      dialog.addEventListener("cancel", handleCancel);
      dialog.addEventListener("close", handleClose);
      dialog.addEventListener("keydown", handleKeyDown);
      dialog.addEventListener("animationend", handleAnimationEnd);
      return () => {
        dialog.removeEventListener("cancel", handleCancel);
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("keydown", handleKeyDown);
        dialog.removeEventListener("animationend", handleAnimationEnd);
      };
    },
    [open, onClose, onAnimationEnd],
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      data-dialog-state={dialogState}
      style={style}
      className={cn(
        "fixed inset-x-0 top-auto bottom-0 m-0 flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden overscroll-contain rounded-t-24 border-0 bg-white p-0 text-ink-950 shadow-lg backdrop:bg-ink-950/40",
        "md:inset-0 md:m-auto md:h-auto md:max-h-[90vh] md:w-[min(1024px,calc(100vw-48px))] md:rounded-24",
        className,
      )}
    >
      <div className={cn("min-h-0 flex-1 overflow-hidden", contentClassName)}>{children}</div>
    </dialog>
  );
}
