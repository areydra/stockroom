"use client";

import { Toast } from "@/components/ui/Toast";

import type { ToastItem } from "../_hooks/use-toast-queue";

export type ProductsToastViewportProps = {
  toast: ToastItem | null;
  onPause: () => void;
  onResume: () => void;
};

export function ProductsToastViewport({ toast, onPause, onResume }: ProductsToastViewportProps) {
  if (toast === null) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div
        role={toast.tone === "error" ? "alert" : "status"}
        className="pointer-events-auto w-full max-w-[342px]"
        onMouseEnter={onPause}
        onMouseLeave={onResume}
        onFocus={onPause}
        onBlur={onResume}
      >
        <Toast
          tone={toast.tone}
          title={toast.title}
          body={toast.body}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          actionDisabled={toast.actionDisabled}
        />
      </div>
    </div>
  );
}
