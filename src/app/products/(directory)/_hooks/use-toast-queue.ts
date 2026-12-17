"use client";

import { useEffect, useRef, useState } from "react";

import { TOAST_ERROR_MS, TOAST_SUCCESS_MS } from "@/constants/inventory";

export type ToastTone = "error" | "success";

export type ToastInput = {
  tone: ToastTone;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
};

export type ToastItem = ToastInput & {
  id: number;
};

export type ToastQueue = {
  active: ToastItem | null;
  enqueue: (toast: ToastInput) => void;
  dismiss: () => void;
  setActionDisabled: (disabled: boolean) => void;
  pause: () => void;
  resume: () => void;
};

export function useToastQueue(): ToastQueue {
  const [queue, setQueue] = useState<ToastItem[]>([]);
  const [paused, setPaused] = useState(false);
  const nextIdRef = useRef(0);

  const active = queue[0] ?? null;
  const activeId = active?.id;
  const activeTone = active?.tone;
  const remainingRef = useRef(0);

  useEffect(
    function resetActiveTimer() {
      if (activeTone === undefined) return;
      remainingRef.current = activeTone === "error" ? TOAST_ERROR_MS : TOAST_SUCCESS_MS;
    },
    [activeId, activeTone],
  );

  useEffect(
    function autoDismissActiveToast() {
      if (activeId === undefined || paused) return;

      const remaining = remainingRef.current;
      const startedAt = Date.now();
      const timeout = window.setTimeout(function removeActiveToast() {
        setQueue((previous) => previous.slice(1));
      }, remaining);

      return function clearAutoDismissTimer() {
        window.clearTimeout(timeout);
        remainingRef.current = Math.max(0, remaining - (Date.now() - startedAt));
      };
    },
    [activeId, paused],
  );

  function enqueue(toast: ToastInput) {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setQueue((previous) => [...previous, { ...toast, id }]);
  }

  function dismiss() {
    setPaused(false);
    setQueue((previous) => previous.slice(1));
  }

  function setActionDisabled(disabled: boolean) {
    setQueue((previous) => {
      const [first, ...rest] = previous;
      if (!first) return previous;
      return [{ ...first, actionDisabled: disabled }, ...rest];
    });
  }

  function pause() {
    setPaused(true);
  }

  function resume() {
    setPaused(false);
  }

  return { active, enqueue, dismiss, setActionDisabled, pause, resume };
}
