"use client";

import { Icon } from "@/components/Icon";
import type { Product } from "@/types/product.types";

export type ProductActionsProps = {
  product: Product;
  onPreview: (product: Product, trigger: HTMLButtonElement) => void;
  onEdit: (product: Product, trigger: HTMLButtonElement) => void;
  onDelete: (product: Product, trigger: HTMLButtonElement) => void;
  disabled?: boolean;
};

export function ProductActions({
  product,
  onPreview,
  onEdit,
  onDelete,
  disabled = false,
}: ProductActionsProps) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label={`View ${product.title}`}
        onClick={(event) => onPreview(product, event.currentTarget)}
        disabled={disabled}
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-500"
      >
        <Icon
          name="eye"
          className="size-4"
        />
      </button>
      <button
        type="button"
        aria-label={`Edit ${product.title}`}
        onClick={(event) => onEdit(product, event.currentTarget)}
        disabled={disabled}
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-500"
      >
        <Icon
          name="pencil"
          className="size-4"
        />
      </button>
      <button
        type="button"
        aria-label={`Delete ${product.title}`}
        onClick={(event) => onDelete(product, event.currentTarget)}
        disabled={disabled}
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-500"
      >
        <Icon
          name="trash"
          className="size-4"
        />
      </button>
    </div>
  );
}
