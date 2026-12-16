"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { SORT_OPTIONS, type SortOption } from "@/constants/inventory";
import { cn } from "@/lib/cn";
import { selectFilters, setCategory, setSort } from "@/store/filters-slice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/store/typed-hooks";

import { useProductCategories } from "../_hooks/use-product-categories";
import { buildCategoryOptions, getCategoryLabelForValue } from "../_lib/category-options";

import { CategoryErrorInline } from "./CategoryErrorInline";
import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";
import { SkeletonButton } from "./ui/SkeletonButton";

export type FilterDrawerProps = {
  onClose: () => void;
};

export function FilterDrawer({ onClose }: FilterDrawerProps) {
  const filters = useAppSelector(selectFilters);
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { categories, isFetching, isError, retry } = useProductCategories();

  const [pendingCategory, setPendingCategory] = useState<string | null>(filters.category);
  const [pendingSort, setPendingSort] = useState(filters.sort);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [categoryExpanded, setCategoryExpanded] = useState(true);
  const [sortExpanded, setSortExpanded] = useState(true);
  const [closing, setClosing] = useState(false);

  const titleId = useId();
  const categoryPanelId = useId();
  const categoryListId = useId();
  const sortPanelId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const closeFinishedRef = useRef(false);

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categories, categoryQuery),
    [categories, categoryQuery],
  );
  const categoryLabel = getCategoryLabelForValue(pendingCategory, categories);
  const sortLabel = SORT_OPTIONS.find((option) => option.value === pendingSort)?.label ?? "Default";

  const finishClose = useCallback(
    function finishClose() {
      if (closeFinishedRef.current) return;
      closeFinishedRef.current = true;
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      onClose();
    },
    [onClose],
  );

  const requestClose = useCallback(
    function requestClose() {
      if (closing || closeFinishedRef.current) return;
      const dialog = dialogRef.current;
      const animationsSupported = dialog !== null && typeof dialog.getAnimations === "function";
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
      }, 260);
    },
    [closing, finishClose],
  );

  useEffect(function showFilterDrawerDialog() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
  }, []);

  useEffect(function clearCloseTimeoutOnUnmount() {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(
    function bindFilterDrawerEvents() {
      const dialog = dialogRef.current;
      if (!dialog) return;

      function handleKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          event.preventDefault();
          requestClose();
        }
      }
      function handleBackdropClick(event: MouseEvent) {
        if (event.target === event.currentTarget) requestClose();
      }
      function handleCancel(event: Event) {
        event.preventDefault();
        requestClose();
      }
      function handleAnimationEnd(event: AnimationEvent) {
        if (closing && event.target === event.currentTarget) finishClose();
      }

      dialog.addEventListener("keydown", handleKeyDown);
      dialog.addEventListener("click", handleBackdropClick);
      dialog.addEventListener("cancel", handleCancel);
      dialog.addEventListener("animationend", handleAnimationEnd);
      return () => {
        dialog.removeEventListener("keydown", handleKeyDown);
        dialog.removeEventListener("click", handleBackdropClick);
        dialog.removeEventListener("cancel", handleCancel);
        dialog.removeEventListener("animationend", handleAnimationEnd);
      };
    },
    [closing, finishClose, requestClose],
  );

  function handleApply() {
    if (closing) return;
    const current = store.getState().filters;
    const categoryChanged = pendingCategory !== current.category;
    const sortChanged = pendingSort !== current.sort;

    if (categoryChanged) dispatch(setCategory(pendingCategory));
    if (sortChanged) dispatch(setSort(pendingSort));
    requestClose();
  }

  const showCategorySkeleton = isFetching && categories === undefined;
  const showCategoryError = isError && categories === undefined;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-drawer-state={closing ? "closing" : "open"}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-[min(342px,calc(100vw-48px))] max-w-none overflow-hidden rounded-l-24 border-0 bg-white p-0 text-ink-950 shadow-lg backdrop:bg-ink-950/40 motion-reduce:animate-none",
        closing ? "animate-drawer-out" : "animate-drawer-in",
      )}
    >
      <div className={cn("flex h-full flex-col", closing && "pointer-events-none")}>
        <header className="mx-6 flex h-[68px] shrink-0 items-center justify-between border-b border-warm-200 pt-1.5">
          <h2
            id={titleId}
            className="text-h3 text-ink-950"
          >
            Filters
          </h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={requestClose}
            className="-mr-3 flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
          >
            <Icon
              name="close"
              className="size-3.5"
            />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-6">
          <section>
            <button
              type="button"
              aria-expanded={categoryExpanded}
              aria-controls={categoryPanelId}
              onClick={() => setCategoryExpanded((expanded) => !expanded)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-warm-200 pt-6 pb-3 text-left focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
            >
              <span className="text-[14px] leading-5 font-semibold text-ink-950">Category</span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-label font-medium text-ink-500">
                  {categoryLabel}
                </span>
                <Icon
                  name="chevron-down"
                  className={cn(
                    "size-3.5 shrink-0 text-ink-500 transition-transform",
                    categoryExpanded && "rotate-180",
                  )}
                />
              </span>
            </button>

            {categoryExpanded ? (
              <div
                id={categoryPanelId}
                className="mt-3 flex flex-col gap-3"
              >
                <div className="relative">
                  <Icon
                    name="search"
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-400"
                  />
                  <input
                    type="text"
                    role="combobox"
                    aria-label="Search categories"
                    aria-controls={categoryListId}
                    aria-expanded="true"
                    aria-autocomplete="list"
                    placeholder="Search categories…"
                    value={categoryQuery}
                    onChange={(event) => setCategoryQuery(event.target.value)}
                    className="h-11 w-full rounded-12 border border-warm-200 bg-white pr-3 pl-10 text-small text-ink-950 placeholder:text-ink-400 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
                  />
                </div>

                {showCategorySkeleton ? (
                  <div className="flex flex-col gap-1 rounded-12 bg-warm-50 p-1">
                    {[0, 1, 2].map((index) => (
                      <div
                        key={index}
                        data-slot="drawer-category-skeleton"
                      >
                        <SkeletonButton className="h-11 w-full" />
                      </div>
                    ))}
                  </div>
                ) : showCategoryError ? (
                  <CategoryErrorInline
                    onRetry={retry}
                    className="px-1 py-2"
                  />
                ) : (
                  <div className="max-h-[250px] [scrollbar-width:thin] overflow-y-auto rounded-12 bg-warm-50 p-1 [&::-webkit-scrollbar]:w-[3px] [&::-webkit-scrollbar-thumb]:rounded-pill [&::-webkit-scrollbar-thumb]:bg-warm-300 [&::-webkit-scrollbar-track]:bg-transparent">
                    <ul
                      id={categoryListId}
                      role="listbox"
                      aria-label="Categories"
                      className="flex flex-col"
                    >
                      {categoryOptions.map((option) => {
                        const selected = option.value === pendingCategory;
                        return (
                          <li key={option.value ?? "all"}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => setPendingCategory(option.value)}
                              className={cn(
                                "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-8 px-3 text-left text-small font-medium text-ink-500",
                                selected && "bg-white font-semibold text-ink-950",
                              )}
                            >
                              <span className="truncate">{option.label}</span>
                              {selected ? (
                                <Icon
                                  name="check"
                                  className="size-3.5 shrink-0 text-coral-600"
                                />
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </section>

          <section className="mt-2">
            <button
              type="button"
              aria-expanded={sortExpanded}
              aria-controls={sortPanelId}
              onClick={() => setSortExpanded((expanded) => !expanded)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-warm-200 pt-6 pb-3 text-left focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
            >
              <span className="text-[14px] leading-5 font-semibold text-ink-950">Sort by</span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-label font-medium text-ink-500">{sortLabel}</span>
                <Icon
                  name="chevron-down"
                  className={cn(
                    "size-3.5 shrink-0 text-ink-500 transition-transform",
                    sortExpanded && "rotate-180",
                  )}
                />
              </span>
            </button>

            {sortExpanded ? (
              <div
                id={sortPanelId}
                className="mt-3"
              >
                <div className="rounded-12 bg-warm-50 p-1">
                  <ul
                    role="listbox"
                    aria-label="Sort by"
                    className="flex flex-col"
                  >
                    {SORT_OPTIONS.map((option: SortOption) => {
                      const selected = option.value === pendingSort;
                      return (
                        <li key={option.value ?? "default"}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => setPendingSort(option.value)}
                            className={cn(
                              "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-8 px-3 text-left text-small font-medium text-ink-500",
                              selected && "bg-white font-semibold text-ink-950",
                            )}
                          >
                            <span className="truncate">{option.label}</span>
                            {selected ? (
                              <Icon
                                name="check"
                                className="size-3.5 shrink-0 text-coral-600"
                              />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        <footer className="sticky bottom-0 shrink-0 bg-white px-6 pt-4 pb-11">
          <Button
            onClick={handleApply}
            className="w-full"
          >
            Apply
          </Button>
        </footer>
      </div>
    </dialog>
  );
}
