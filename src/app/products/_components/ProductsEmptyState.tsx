"use client";

import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { clearFilters } from "@/store/filters-slice";
import { useAppDispatch } from "@/store/typed-hooks";

export function ProductsEmptyState() {
  const dispatch = useAppDispatch();

  return (
    <section
      aria-labelledby="products-empty-title"
      className="flex flex-col items-center gap-4 rounded-16 bg-white px-6 py-12 text-center shadow-sm"
    >
      <span className="flex size-16 items-center justify-center rounded-pill bg-warm-50 text-ink-400">
        <Icon
          name="search"
          className="size-6"
        />
      </span>
      <h2
        id="products-empty-title"
        className="text-h2 font-bold text-ink-950"
      >
        No products match
      </h2>
      <p className="max-w-sm text-small text-ink-500">
        Try a different search, or clear the filters to see all products.
      </p>
      <Button onClick={() => dispatch(clearFilters())}>Clear filters</Button>
    </section>
  );
}
