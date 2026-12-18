"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CLOSE_ANIMATION_FALLBACK_MS = 260;

export function useDialogCloseTransition(onClose: () => void) {
  const [closing, setClosing] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);
  const closeFinishedRef = useRef(false);
  const pendingCloseActionRef = useRef<(() => void) | null>(null);

  const finishClose = useCallback(function finishClose() {
    if (closeFinishedRef.current) return;
    closeFinishedRef.current = true;
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    const action = pendingCloseActionRef.current;
    pendingCloseActionRef.current = null;
    action?.();
  }, []);

  const requestClose = useCallback(
    function requestClose(action?: () => void) {
      if (closing || closeFinishedRef.current) return;
      pendingCloseActionRef.current = action ?? onClose;
      const animationsSupported =
        typeof HTMLDialogElement !== "undefined" &&
        typeof HTMLDialogElement.prototype.getAnimations === "function";
      const mediaAvailable =
        typeof window !== "undefined" && typeof window.matchMedia === "function";
      if (
        !animationsSupported ||
        !mediaAvailable ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        finishClose();
        return;
      }
      setClosing(true);
      closeTimeoutRef.current = window.setTimeout(function finishAfterTimeout() {
        finishClose();
      }, CLOSE_ANIMATION_FALLBACK_MS);
    },
    [closing, finishClose, onClose],
  );

  const handleDialogAnimationEnd = useCallback(
    function handleDialogAnimationEnd() {
      if (closing) finishClose();
    },
    [closing, finishClose],
  );

  useEffect(function clearCloseTimeoutOnUnmount() {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    };
  }, []);

  return { closing, requestClose, handleDialogAnimationEnd };
}
