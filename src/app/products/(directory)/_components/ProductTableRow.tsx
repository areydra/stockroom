import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/product.types";

import { BadgeStock } from "./BadgeStock";
import { ProductActions } from "./ProductActions";
import { ProductThumb } from "./ProductThumb";

export type ProductTableRowProps = {
  product: Product;
  categoryLabel: string;
  onPreview: (product: Product, trigger: HTMLButtonElement) => void;
  onEdit: (product: Product, trigger: HTMLButtonElement) => void;
  onDelete: (product: Product, trigger: HTMLButtonElement) => void;
  pending?: boolean;
};

export function ProductTableRow({
  product,
  categoryLabel,
  onPreview,
  onEdit,
  onDelete,
  pending = false,
}: ProductTableRowProps) {
  return (
    <tr className="h-16 border-t border-warm-200">
      <td className="px-4">
        <div className="flex min-w-0 items-center gap-3">
          <ProductThumb
            variant="row"
            title={product.title}
            thumbnail={product.thumbnail}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-small font-semibold text-ink-950">{product.title}</p>
            <p className="truncate text-caption text-ink-400">{product.sku}</p>
          </div>
        </div>
      </td>
      <td className="px-4">
        <span className="block truncate text-small text-ink-500">{categoryLabel}</span>
      </td>
      <td className="px-4 text-small font-semibold whitespace-nowrap text-ink-950">
        {formatPrice(product.price)}
      </td>
      <td className="px-4 text-small font-medium text-ink-500">{product.stock}</td>
      <td className="px-4">
        <BadgeStock
          status={product.availabilityStatus}
          saving={pending}
        />
      </td>
      <td className="px-4">
        <div className="flex justify-end">
          <ProductActions
            product={product}
            onPreview={onPreview}
            onEdit={onEdit}
            onDelete={onDelete}
            disabled={pending}
          />
        </div>
      </td>
    </tr>
  );
}
