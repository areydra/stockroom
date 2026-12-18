import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/product.types";

import { BadgeStock } from "./BadgeStock";
import { ProductActions } from "./ProductActions";
import { ProductThumb } from "./ProductThumb";

export type ProductCardProps = {
  product: Product;
  categoryLabel: string;
  onPreview: (product: Product, trigger: HTMLButtonElement) => void;
  onEdit: (product: Product, trigger: HTMLButtonElement) => void;
  onDelete: (product: Product, trigger: HTMLButtonElement) => void;
  pending?: boolean;
};

export function ProductCard({
  product,
  categoryLabel,
  onPreview,
  onEdit,
  onDelete,
  pending = false,
}: ProductCardProps) {
  return (
    <li className="flex min-h-[234px] flex-col rounded-16 bg-white p-4 shadow-sm">
      <div className="relative">
        <ProductThumb
          variant="card"
          title={product.title}
          thumbnail={product.thumbnail}
        />
        <div className="absolute top-2 right-2 flex h-11 overflow-hidden rounded-pill bg-white shadow-sm">
          <ProductActions
            product={product}
            onPreview={onPreview}
            onEdit={onEdit}
            onDelete={onDelete}
            disabled={pending}
          />
        </div>
      </div>
      <p className="mt-3 truncate text-small font-semibold text-ink-950">{product.title}</p>
      <p className="truncate text-caption font-medium text-ink-400">{categoryLabel}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="text-body font-bold text-ink-950">{formatPrice(product.price)}</span>
        <BadgeStock
          status={product.availabilityStatus}
          saving={pending}
        />
      </div>
    </li>
  );
}
