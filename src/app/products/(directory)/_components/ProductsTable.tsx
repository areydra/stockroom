import { getCategoryLabel } from "@/lib/product-category-label";
import type { Category, Product } from "@/types/product.types";

import { ProductPhoneRow } from "./ProductPhoneRow";
import { ProductsTableHead } from "./ProductsTableHead";
import { ProductTableRow } from "./ProductTableRow";

export type ProductsTableProps = {
  products: readonly Product[];
  categories: readonly Category[] | undefined;
  onEditProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onDeleteProduct: (product: Product, trigger: HTMLButtonElement) => void;
  pendingProductIds?: ReadonlySet<number>;
};

export function ProductsTable({
  products,
  categories,
  onEditProduct,
  onDeleteProduct,
  pendingProductIds,
}: ProductsTableProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-16 bg-white shadow-sm md:block">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[35.5%] lg:w-[39%]" />
            <col className="w-[15.5%] lg:w-[21%]" />
            <col className="w-[13%] lg:w-[11%]" />
            <col className="w-[7%] lg:w-[9.7%]" />
            <col className="w-[16.3%] lg:w-[10%]" />
            <col className="w-[12.7%] lg:w-[9.3%]" />
          </colgroup>
          <ProductsTableHead />
          <tbody>
            {products.map((product) => (
              <ProductTableRow
                key={product.id}
                product={product}
                categoryLabel={getCategoryLabel(product.category, categories)}
                onEdit={onEditProduct}
                onDelete={onDeleteProduct}
                pending={pendingProductIds?.has(product.id) ?? false}
              />
            ))}
          </tbody>
        </table>
      </div>

      <ul
        aria-label="Products"
        className="flex flex-col gap-3 md:hidden"
      >
        {products.map((product) => (
          <ProductPhoneRow
            key={product.id}
            product={product}
            categoryLabel={getCategoryLabel(product.category, categories)}
            onEdit={onEditProduct}
            onDelete={onDeleteProduct}
            pending={pendingProductIds?.has(product.id) ?? false}
          />
        ))}
      </ul>
    </>
  );
}
