"use client";

import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

import { useSearchInput } from "../_hooks/use-search-input";

export type SearchFieldProps = {
  className?: string;
};

export function SearchField({ className }: SearchFieldProps) {
  const { value, onChange, onClear } = useSearchInput();

  return (
    <div className={cn("relative", className)}>
      <Icon
        name="search"
        className={cn(
          "pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2",
          value.length > 0 ? "text-ink-950" : "text-ink-400",
        )}
      />
      <input
        type="search"
        aria-label="Search products"
        placeholder="Search products…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-12 border border-warm-200 bg-white pr-11 pl-10 text-small text-ink-950 placeholder:text-ink-500 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value.length > 0 ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={onClear}
          className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
        >
          <Icon
            name="close"
            className="size-4"
          />
        </button>
      ) : null}
    </div>
  );
}
