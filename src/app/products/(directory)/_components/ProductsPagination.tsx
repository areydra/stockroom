"use client";

import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import { setPage } from "@/store/filters-slice";
import { useAppDispatch } from "@/store/typed-hooks";

import {
  buildPageWindow,
  formatRangeLabel,
  getTotalPages,
  type PageWindowItem,
} from "../_lib/pagination";

export type ProductsPaginationProps = {
  page: number;
  total: number;
  disabled?: boolean;
};

function buildCompactWindow(page: number, totalPages: number): PageWindowItem[] {
  const max = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), max);
  if (max <= 3) {
    const all: number[] = [];
    for (let index = 1; index <= max; index += 1) all.push(index);
    return all;
  }
  if (current <= 2) return [1, 2, "ellipsis", max];
  if (current >= max - 1) return [1, "ellipsis", max - 1, max];
  return [1, "ellipsis", current, "ellipsis", max];
}

const arrowBase =
  "flex items-center justify-center rounded-12 text-ink-500 transition-colors hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40";

const pageBase =
  "flex items-center justify-center text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40";

function pageButtonClass(active: boolean, compact: boolean): string {
  return cn(
    pageBase,
    active ? "bg-ink-950 text-white" : "text-ink-500 hover:bg-warm-100",
    compact ? "size-11 rounded-12" : "size-8 rounded-8",
  );
}

function renderPageButtons(
  items: readonly PageWindowItem[],
  page: number,
  disabled: boolean,
  compact: boolean,
  onPage: (target: number) => void,
) {
  return items.map((item, index) =>
    item === "ellipsis" ? (
      <span
        key={`ellipsis-${index}`}
        aria-hidden="true"
        className="flex size-4 items-center justify-center text-small text-ink-400"
      >
        …
      </span>
    ) : (
      <button
        key={item}
        type="button"
        aria-current={item === page ? "page" : undefined}
        disabled={disabled}
        onClick={() => onPage(item)}
        className={pageButtonClass(item === page, compact)}
      >
        {item}
      </button>
    ),
  );
}

export function ProductsPagination({ page, total, disabled = false }: ProductsPaginationProps) {
  const dispatch = useAppDispatch();
  const totalPages = getTotalPages(total);
  const controlsDisabled = disabled || total <= 0;
  const previousDisabled = controlsDisabled || page <= 1;
  const nextDisabled = controlsDisabled || page >= totalPages;

  const desktopItems = buildPageWindow(page, totalPages);
  const compactItems = buildCompactWindow(page, totalPages);

  function handlePage(target: number) {
    if (controlsDisabled) return;
    dispatch(setPage(target));
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex h-14 w-full items-center justify-between gap-2 md:h-16"
    >
      <p className="text-label font-medium text-ink-500">{formatRangeLabel(page, total)}</p>

      <div
        data-slot="pagination-desktop"
        className="hidden items-center gap-1 md:flex"
      >
        <button
          type="button"
          aria-label="Previous page"
          disabled={previousDisabled}
          onClick={() => handlePage(Math.max(1, page - 1))}
          className={cn(arrowBase, "size-8")}
        >
          <Icon
            name="chevron-left"
            className="size-4"
          />
        </button>
        {renderPageButtons(desktopItems, page, controlsDisabled, false, handlePage)}
        <button
          type="button"
          aria-label="Next page"
          disabled={nextDisabled}
          onClick={() => handlePage(Math.min(totalPages, page + 1))}
          className={cn(arrowBase, "size-8")}
        >
          <Icon
            name="chevron-right"
            className="size-4"
          />
        </button>
      </div>

      <div
        data-slot="pagination-compact"
        className="flex items-center gap-1 md:hidden"
      >
        <button
          type="button"
          aria-label="Previous page"
          disabled={previousDisabled}
          onClick={() => handlePage(Math.max(1, page - 1))}
          className={cn(arrowBase, "size-11")}
        >
          <Icon
            name="chevron-left"
            className="size-4"
          />
        </button>
        {renderPageButtons(compactItems, page, controlsDisabled, true, handlePage)}
        <button
          type="button"
          aria-label="Next page"
          disabled={nextDisabled}
          onClick={() => handlePage(Math.min(totalPages, page + 1))}
          className={cn(arrowBase, "size-11")}
        >
          <Icon
            name="chevron-right"
            className="size-4"
          />
        </button>
      </div>
    </nav>
  );
}
