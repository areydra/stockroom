import { getCategoryLabel } from "@/lib/product-category-label";
import type { Category, Product } from "@/types/product.types";

import { ProductCard } from "./ProductCard";

export type ProductsCardGridProps = {
  products: readonly Product[];
  categories: readonly Category[] | undefined;
  onPreviewProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onEditProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onDeleteProduct: (product: Product, trigger: HTMLButtonElement) => void;
  pendingProductIds?: ReadonlySet<number>;
};

export function ProductsCardGrid({
  products,
  categories,
  onPreviewProduct,
  onEditProduct,
  onDeleteProduct,
  pendingProductIds,
}: ProductsCardGridProps) {
  return (
    <ul
      aria-label="Products"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          categoryLabel={getCategoryLabel(product.category, categories)}
          onPreview={onPreviewProduct}
          onEdit={onEditProduct}
          onDelete={onDeleteProduct}
          pending={pendingProductIds?.has(product.id) ?? false}
        />
      ))}
    </ul>
  );
}
