"use client";

import { Icon } from "@/components/Icon";
import { setPage } from "@/store/filters-slice";
import { useAppDispatch } from "@/store/typed-hooks";

import {
  buildCompactWindow,
  buildPageWindow,
  formatRangeLabel,
  getTotalPages,
  paginationArrowClassName,
} from "../_lib/pagination";

import { ProductsPaginationPageButtons } from "./ProductsPaginationPageButtons";

export type ProductsPaginationProps = {
  page: number;
  total: number;
  disabled?: boolean;
};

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
          className={paginationArrowClassName(false)}
        >
          <Icon
            name="chevron-left"
            className="size-4"
          />
        </button>
        <ProductsPaginationPageButtons
          items={desktopItems}
          page={page}
          disabled={controlsDisabled}
          compact={false}
          onPage={handlePage}
        />
        <button
          type="button"
          aria-label="Next page"
          disabled={nextDisabled}
          onClick={() => handlePage(Math.min(totalPages, page + 1))}
          className={paginationArrowClassName(false)}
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
          className={paginationArrowClassName(true)}
        >
          <Icon
            name="chevron-left"
            className="size-4"
          />
        </button>
        <ProductsPaginationPageButtons
          items={compactItems}
          page={page}
          disabled={controlsDisabled}
          compact
          onPage={handlePage}
        />
        <button
          type="button"
          aria-label="Next page"
          disabled={nextDisabled}
          onClick={() => handlePage(Math.min(totalPages, page + 1))}
          className={paginationArrowClassName(true)}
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
