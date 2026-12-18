import { getCategoryLabel } from "@/lib/product-category-label";
import type { Category, Product } from "@/types/product.types";

import { ProductPhoneRow } from "./ProductPhoneRow";
import { ProductsTableHead } from "./ProductsTableHead";
import { ProductTableRow } from "./ProductTableRow";

export type ProductsTableProps = {
  products: readonly Product[];
  categories: readonly Category[] | undefined;
  onPreviewProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onEditProduct: (product: Product, trigger: HTMLButtonElement) => void;
  onDeleteProduct: (product: Product, trigger: HTMLButtonElement) => void;
  pendingProductIds?: ReadonlySet<number>;
};

export function ProductsTable({
  products,
  categories,
  onPreviewProduct,
  onEditProduct,
  onDeleteProduct,
  pendingProductIds,
}: ProductsTableProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-16 bg-white shadow-sm md:block">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[31%] lg:w-[34.5%]" />
            <col className="w-[12%] lg:w-[17%]" />
            <col className="w-[12.5%] lg:w-[11.5%]" />
            <col className="w-[6.5%] lg:w-[8%]" />
            <col className="w-[16.5%] lg:w-[14%]" />
            <col className="w-[21.5%] lg:w-[15%]" />
          </colgroup>
          <ProductsTableHead />
          <tbody>
            {products.map((product) => (
              <ProductTableRow
                key={product.id}
                product={product}
                categoryLabel={getCategoryLabel(product.category, categories)}
                onPreview={onPreviewProduct}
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
            onPreview={onPreviewProduct}
            onEdit={onEditProduct}
            onDelete={onDeleteProduct}
            pending={pendingProductIds?.has(product.id) ?? false}
          />
        ))}
      </ul>
    </>
  );
}
