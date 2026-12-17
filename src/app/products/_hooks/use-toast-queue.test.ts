import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TOAST_ERROR_MS, TOAST_SUCCESS_MS } from "@/constants/inventory";

import { useToastQueue } from "./use-toast-queue";

describe("useToastQueue", () => {
  it("shows one toast at a time and dismisses FIFO", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToastQueue());

    act(() => {
      result.current.enqueue({ tone: "error", title: "First", body: "first" });
      result.current.enqueue({ tone: "success", title: "Second", body: "second" });
    });

    expect(result.current.active?.title).toBe("First");
    act(() => vi.advanceTimersByTime(TOAST_ERROR_MS - 1));
    expect(result.current.active?.title).toBe("First");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.active?.title).toBe("Second");
    act(() => vi.advanceTimersByTime(TOAST_SUCCESS_MS));
    expect(result.current.active).toBeNull();
  });

  it("pauses the active timer while hovered or focused and resumes", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToastQueue());

    act(() => result.current.enqueue({ tone: "error", title: "Error", body: "" }));
    act(() => vi.advanceTimersByTime(3000));
    act(() => result.current.pause());
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.active?.title).toBe("Error");
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.active).toBeNull();
  });

  it("retains each queued Retry callback until that toast is displayed", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result } = renderHook(() => useToastQueue());

    act(() => {
      result.current.enqueue({
        tone: "error",
        title: "One",
        body: "",
        actionLabel: "Retry",
        onAction: first,
      });
      result.current.enqueue({
        tone: "error",
        title: "Two",
        body: "",
        actionLabel: "Retry",
        onAction: second,
      });
      result.current.dismiss();
    });

    expect(result.current.active?.onAction).toBe(second);
    act(() => result.current.active?.onAction?.());
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("updates and clears the active action disabled state for retries", () => {
    const { result } = renderHook(() => useToastQueue());
    act(() =>
      result.current.enqueue({
        tone: "error",
        title: "One",
        body: "",
        actionLabel: "Retry",
        onAction: vi.fn(),
      }),
    );
    expect(result.current.active?.actionDisabled).toBeFalsy();
    act(() => result.current.setActionDisabled(true));
    expect(result.current.active?.actionDisabled).toBe(true);
    act(() => result.current.dismiss());
    expect(result.current.active).toBeNull();
  });
});
