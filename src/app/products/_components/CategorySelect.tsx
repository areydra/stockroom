"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { cn } from "@/lib/cn";
import { setCategory } from "@/store/filters-slice";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";

import { useProductCategories } from "../_hooks/use-product-categories";
import { buildCategoryOptions, getCategoryLabelForValue } from "../_lib/category-options";

import { CategoryErrorInline } from "./CategoryErrorInline";
import { Icon } from "./ui/Icon";
import { SkeletonButton } from "./ui/SkeletonButton";

export type CategorySelectProps = {
  className?: string;
};

export function CategorySelect({ className }: CategorySelectProps) {
  const category = useAppSelector((state) => state.filters.category);
  const dispatch = useAppDispatch();
  const { categories, isFetching, isError, retry } = useProductCategories();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const options = useMemo(() => buildCategoryOptions(categories, query), [categories, query]);
  const triggerLabel = getCategoryLabelForValue(category, categories);

  useEffect(
    function focusCategorySearch() {
      if (open) searchRef.current?.focus();
    },
    [open],
  );

  useEffect(
    function closeMenuOnOutsidePointer() {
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

  function closeMenu(restoreFocus: boolean) {
    setOpen(false);
    setQuery("");
    if (restoreFocus) triggerRef.current?.focus();
  }

  function openMenu() {
    const initialOptions = buildCategoryOptions(categories, "");
    const selectedIndex = initialOptions.findIndex((option) => option.value === category);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setQuery("");
    setOpen(true);
  }

  function moveActive(delta: number) {
    if (options.length === 0) return;
    setActiveIndex((previous) => {
      const current = previous < 0 ? 0 : Math.min(previous, options.length - 1);
      return (current + delta + options.length) % options.length;
    });
  }

  function choose(value: string | null) {
    if (value === category) {
      closeMenu(true);
      return;
    }
    dispatch(setCategory(value));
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
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu(true);
    }
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const active = options[activeIndex];
      if (active) choose(active.value);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    }
  }

  const showTriggerError = isError && (!open || categories !== undefined);
  const showMenuSkeleton = isFetching && categories === undefined;
  const showMenuError = isError && categories === undefined;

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
        <span className="truncate">{triggerLabel}</span>
        <Icon
          name="chevron-down"
          className={cn("size-4 shrink-0 text-ink-500 transition-transform", open && "rotate-180")}
        />
      </button>

      {showTriggerError ? (
        <div className="absolute top-full left-0 z-40 mt-1 rounded-8 bg-white px-2 py-1 shadow-sm">
          <CategoryErrorInline onRetry={retry} />
        </div>
      ) : null}

      {open ? (
        <div className="absolute top-full left-0 z-30 mt-2 flex max-h-[320px] w-[320px] flex-col overflow-hidden rounded-16 bg-white shadow-md">
          <div className="shrink-0 border-b border-warm-200 p-2">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              />
              <input
                ref={searchRef}
                type="text"
                role="combobox"
                aria-label="Search categories"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-autocomplete="list"
                placeholder="Search categories…"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                className="h-11 w-full rounded-12 border border-warm-300 bg-white pr-3 pl-9 text-small text-ink-950 placeholder:text-ink-400 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-1">
            {showMenuSkeleton ? (
              <div className="flex flex-col gap-2 p-1">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    data-slot="category-skeleton"
                  >
                    <SkeletonButton className="h-[34px] w-full" />
                  </div>
                ))}
              </div>
            ) : showMenuError ? (
              <div className="p-3">
                <CategoryErrorInline onRetry={retry} />
              </div>
            ) : (
              <ul
                id={listboxId}
                role="listbox"
                aria-label="Categories"
                className="flex flex-col"
              >
                {options.map((option, index) => {
                  const selected = option.value === category;
                  return (
                    <li key={option.value ?? "all"}>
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
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
