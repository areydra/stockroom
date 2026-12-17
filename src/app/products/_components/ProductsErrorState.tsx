"use client";

import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/Button";

export type ProductsErrorStateProps = {
  onRetry: () => void;
};

export function ProductsErrorState({ onRetry }: ProductsErrorStateProps) {
  return (
    <section
      role="alert"
      aria-labelledby="products-error-title"
      className="flex flex-col items-center gap-4 rounded-16 bg-white px-6 py-12 text-center shadow-sm"
    >
      <span className="flex size-16 items-center justify-center rounded-pill bg-warm-50 text-ink-400">
        <Icon
          name="alert"
          className="size-6"
        />
      </span>
      <h2
        id="products-error-title"
        className="text-h2 font-bold text-ink-950"
      >
        Couldn&apos;t load products
      </h2>
      <p className="max-w-sm text-small text-ink-500">Check your connection and try again.</p>
      <Button onClick={onRetry}>Retry</Button>
    </section>
  );
}
