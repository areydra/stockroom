import type { Category, Product } from "@/types/product.types";

import { getCategoryLabel } from "../_lib/category-label";

import { ProductCard } from "./ProductCard";

export type ProductsCardGridProps = {
  products: readonly Product[];
  categories: readonly Category[] | undefined;
};

export function ProductsCardGrid({ products, categories }: ProductsCardGridProps) {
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
        />
      ))}
    </ul>
  );
}
