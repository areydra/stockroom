"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/Button";
import type { Product } from "@/types/product.types";

export type ConfirmDeleteDialogProps = {
  product: Product;
  onClose: () => void;
  onConfirm: (product: Product) => void;
};

export function ConfirmDeleteDialog({ product, onClose, onConfirm }: ConfirmDeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(function showDeleteDialog() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    cancelRef.current?.focus();
  }, []);

  useEffect(
    function bindDeleteDialogEvents() {
      const dialog = dialogRef.current;
      if (!dialog) return;

      function handleKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }
      function handleBackdropClick(event: MouseEvent) {
        if (event.target === event.currentTarget) onClose();
      }
      function handleCancel(event: Event) {
        event.preventDefault();
        onClose();
      }

      dialog.addEventListener("keydown", handleKeyDown);
      dialog.addEventListener("click", handleBackdropClick);
      dialog.addEventListener("cancel", handleCancel);
      return () => {
        dialog.removeEventListener("keydown", handleKeyDown);
        dialog.removeEventListener("click", handleBackdropClick);
        dialog.removeEventListener("cancel", handleCancel);
      };
    },
    [onClose],
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 m-auto h-[196px] max-h-none w-[342px] max-w-[calc(100vw-32px)] rounded-24 border-0 bg-white p-0 text-ink-950 shadow-lg backdrop:bg-ink-950/40"
    >
      <div className="flex h-full flex-col px-6 py-6">
        <h2
          id="confirm-delete-title"
          className="text-h2 text-ink-950"
        >
          Delete product?
        </h2>
        <p className="mt-2 text-small text-ink-500">
          {product.title} will be removed from the directory. Past transactions keep their lines.
        </p>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button
            ref={cancelRef}
            variant="quiet"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm(product);
              onClose();
            }}
          >
            Delete
          </Button>
        </div>
      </div>
    </dialog>
  );
}
