import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/product.types";

import { BadgeStock } from "./BadgeStock";
import { ProductThumb } from "./ProductThumb";

export type ProductPhoneRowProps = {
  product: Product;
  categoryLabel: string;
};

export function ProductPhoneRow({ product, categoryLabel }: ProductPhoneRowProps) {
  const meta = `${categoryLabel} · ${product.sku}`;

  return (
    <li className="flex h-24 items-center gap-3 rounded-16 bg-white p-3 shadow-sm">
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
      <div className="flex w-22 shrink-0 flex-col items-end gap-1">
        <BadgeStock status={product.availabilityStatus} />
        <span className="text-caption text-ink-500">{product.stock} in stock</span>
      </div>
    </li>
  );
}
