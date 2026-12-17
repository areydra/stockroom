"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Ref } from "react";

import { Icon } from "@/components/Icon";
import { CategoryErrorInline } from "@/components/products/CategoryErrorInline";
import { FieldHint } from "@/components/ui/FieldHint";
import { SkeletonButton } from "@/components/ui/SkeletonButton";
import { useProductCategories } from "@/hooks/use-product-categories";
import { cn } from "@/lib/cn";
import { buildCategoryOptions, getCategoryLabelForValue } from "@/lib/product-category-options";

export type CategoryFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
  triggerRef?: Ref<HTMLButtonElement>;
};

export function CategoryField({
  id,
  value,
  onChange,
  onBlur,
  error,
  triggerRef,
}: CategoryFieldProps) {
  const { categories, isFetching, isError, retry } = useProductCategories();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const options = useMemo(
    () => buildCategoryOptions(categories, query).filter((option) => option.value !== null),
    [categories, query],
  );
  const label = value ? getCategoryLabelForValue(value, categories) : "Select a category";
  const disabled = isError;

  useEffect(
    function closeCategoryMenuOnOutsidePointer() {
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

  function choose(slug: string) {
    onChange(slug);
    onBlur();
    setOpen(false);
    setQuery("");
  }

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col gap-1.5"
    >
      <label
        htmlFor={id}
        className="text-label text-ink-950"
      >
        Category
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-describedby={error ? `${id}-error` : undefined}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((previous) => !previous);
        }}
        onBlur={onBlur}
        className={cn(
          "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-12 border bg-white px-3 text-left text-small text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          error ? "border-red-500" : "border-warm-200",
        )}
      >
        <span className="truncate">{label}</span>
        <Icon
          name="chevron-down"
          className="size-4 shrink-0 text-ink-500"
        />
      </button>

      {isError ? (
        <CategoryErrorInline
          onRetry={retry}
          className="text-caption"
        />
      ) : null}

      <FieldHint
        id={id}
        error={error}
      />

      {open ? (
        <div className="absolute top-full left-0 z-30 mt-2 flex max-h-[320px] w-[320px] flex-col overflow-hidden rounded-16 bg-white shadow-md">
          <div className="shrink-0 border-b border-warm-200 p-2">
            <input
              type="text"
              role="combobox"
              aria-label="Search categories"
              aria-controls={listboxId}
              aria-expanded="true"
              placeholder="Search categories…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 w-full rounded-12 border border-warm-300 bg-white px-3 text-small text-ink-950 placeholder:text-ink-400 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-1">
            {isFetching && categories === undefined ? (
              <div className="flex flex-col gap-2 p-1">
                {[0, 1, 2].map((index) => (
                  <SkeletonButton
                    key={index}
                    className="h-[34px] w-full"
                  />
                ))}
              </div>
            ) : (
              <ul
                id={listboxId}
                role="listbox"
                aria-label="Categories"
                className="flex flex-col"
              >
                {options.map((option) => {
                  const selected = option.value === value;
                  return (
                    <li key={option.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          if (option.value !== null) choose(option.value);
                        }}
                        className={cn(
                          "flex min-h-[34px] w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-3 text-left text-small font-medium text-ink-500",
                          selected && "bg-warm-50 font-semibold text-ink-950 shadow-sm",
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
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
