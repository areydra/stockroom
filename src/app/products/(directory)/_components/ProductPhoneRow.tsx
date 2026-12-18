import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/product.types";

import { BadgeStock } from "./BadgeStock";
import { ProductActions } from "./ProductActions";
import { ProductThumb } from "./ProductThumb";

export type ProductPhoneRowProps = {
  product: Product;
  categoryLabel: string;
  onPreview: (product: Product, trigger: HTMLButtonElement) => void;
  onEdit: (product: Product, trigger: HTMLButtonElement) => void;
  onDelete: (product: Product, trigger: HTMLButtonElement) => void;
  pending?: boolean;
};

export function ProductPhoneRow({
  product,
  categoryLabel,
  onPreview,
  onEdit,
  onDelete,
  pending = false,
}: ProductPhoneRowProps) {
  const meta = `${categoryLabel} · ${product.sku}`;

  return (
    <li className="relative flex h-24 items-center gap-3 rounded-16 bg-white p-3 shadow-sm">
      <ProductThumb
        variant="phone"
        title={product.title}
        thumbnail={product.thumbnail}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-small font-semibold text-ink-950">{product.title}</p>
        <p className="truncate text-caption text-ink-400">{meta}</p>
        <p className="truncate text-small font-semibold text-ink-950">
          {formatPrice(product.price)}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="w-33 shrink-0"
      />
      <div className="absolute top-1.5 right-3 flex w-33 flex-col items-end gap-1">
        <BadgeStock
          status={product.availabilityStatus}
          saving={pending}
        />
        <span className="text-caption text-ink-500">{product.stock} in stock</span>
        <ProductActions
          product={product}
          onPreview={onPreview}
          onEdit={onEdit}
          onDelete={onDelete}
          disabled={pending}
        />
      </div>
    </li>
  );
}
