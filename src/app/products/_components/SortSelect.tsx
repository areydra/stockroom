"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { SORT_OPTIONS, type SortOption } from "@/constants/inventory";
import { cn } from "@/lib/cn";
import { setSort } from "@/store/filters-slice";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";
import type { SortValue } from "@/types/product.types";

import { Icon } from "./ui/Icon";

export type SortSelectProps = {
  className?: string;
};

function sortLabelFor(value: SortValue | null): string {
  const match = SORT_OPTIONS.find((option) => option.value === value);
  return match ? match.label : "Default";
}

export function SortSelect({ className }: SortSelectProps) {
  const sort = useAppSelector((state) => state.filters.sort);
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(
    function closeSortMenuOnOutsidePointer() {
      if (!open) return;
      function handlePointerDown(event: MouseEvent) {
        if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      }
      document.addEventListener("mousedown", handlePointerDown);
      return () => document.removeEventListener("mousedown", handlePointerDown);
    },
    [open],
  );

  function openMenu() {
    const selectedIndex = SORT_OPTIONS.findIndex((option) => option.value === sort);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function closeMenu(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function moveActive(delta: number) {
    setActiveIndex(
      (previous) =>
        (Math.min(Math.max(previous, 0), SORT_OPTIONS.length - 1) + delta + SORT_OPTIONS.length) %
        SORT_OPTIONS.length,
    );
  }

  function choose(value: SortValue | null) {
    if (value === sort) {
      closeMenu(true);
      return;
    }
    dispatch(setSort(value));
    closeMenu(true);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        moveActive(event.key === "ArrowDown" ? 1 : -1);
      }
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const active = SORT_OPTIONS[activeIndex];
      if (active) choose(active.value);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu(true);
    }
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className="flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-12 border border-warm-200 bg-white pr-[18px] pl-3.5 text-left text-small font-medium text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
      >
        <span className="truncate">{sortLabelFor(sort)}</span>
        <Icon
          name="chevron-down"
          className={cn("size-4 shrink-0 text-ink-500 transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Sort by"
          className="absolute top-full left-0 z-30 mt-2 w-[220px] rounded-16 bg-white p-1 shadow-md"
        >
          {SORT_OPTIONS.map((option: SortOption, index) => {
            const selected = option.value === sort;
            return (
              <li key={option.value ?? "default"}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => choose(option.value)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={cn(
                    "flex min-h-[34px] w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-3 text-left text-small text-ink-950",
                    index === activeIndex && "bg-warm-50",
                    selected && "bg-warm-50 font-semibold shadow-sm",
                  )}
                >
                  <span className="truncate">{option.label}</span>
                  {selected ? (
                    <Icon
                      name="check"
                      className="size-4 shrink-0 text-coral-600"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
