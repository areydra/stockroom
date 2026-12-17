import { pageButtonClassName } from "../_lib/pagination";

import type { PageWindowItem } from "../_lib/pagination";

export type ProductsPaginationPageButtonsProps = {
  items: readonly PageWindowItem[];
  page: number;
  disabled: boolean;
  compact: boolean;
  onPage: (target: number) => void;
};

export function ProductsPaginationPageButtons({
  items,
  page,
  disabled,
  compact,
  onPage,
}: ProductsPaginationPageButtonsProps) {
  return (
    <>
      {items.map((item, index) =>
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
            className={pageButtonClassName(item === page, compact)}
          >
            {item}
          </button>
        ),
      )}
    </>
  );
}
