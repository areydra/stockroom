import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/product.types";

import { BadgeStock } from "./BadgeStock";
import { ProductThumb } from "./ProductThumb";

export type ProductCardProps = {
  product: Product;
  categoryLabel: string;
};

export function ProductCard({ product, categoryLabel }: ProductCardProps) {
  return (
    <li className="flex min-h-[234px] flex-col rounded-16 bg-white p-4 shadow-sm">
      <ProductThumb
        variant="card"
        title={product.title}
        thumbnail={product.thumbnail}
      />
      <p className="mt-3 truncate text-small font-semibold text-ink-950">{product.title}</p>
      <p className="truncate text-caption font-medium text-ink-400">{categoryLabel}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="text-body font-bold text-ink-950">{formatPrice(product.price)}</span>
        <BadgeStock status={product.availabilityStatus} />
      </div>
    </li>
  );
}
