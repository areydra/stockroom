"use client";

import type { Product } from "@/types/product.types";

import { Icon } from "./ui/Icon";

export type ProductActionsProps = {
  product: Product;
  onEdit: (product: Product, trigger: HTMLButtonElement) => void;
  onDelete: (product: Product, trigger: HTMLButtonElement) => void;
};

export function ProductActions({ product, onEdit, onDelete }: ProductActionsProps) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label={`Edit ${product.title}`}
        onClick={(event) => onEdit(product, event.currentTarget)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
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
        className="flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
      >
        <Icon
          name="trash"
          className="size-4"
        />
      </button>
    </div>
  );
}
