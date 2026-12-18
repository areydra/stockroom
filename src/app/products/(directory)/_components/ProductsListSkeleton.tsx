import { PAGE_SIZE } from "@/constants/inventory";

import { ProductCardSkeleton } from "./ProductCardSkeleton";
import { ProductPhoneRowSkeleton } from "./ProductPhoneRowSkeleton";
import { ProductsTableHead } from "./ProductsTableHead";
import { ProductTableRowSkeleton } from "./ProductTableRowSkeleton";

export type ProductsListSkeletonProps = {
  viewMode?: "table" | "cards";
};

export function ProductsListSkeleton({ viewMode = "table" }: ProductsListSkeletonProps) {
  const skeletonItems = Array.from({ length: PAGE_SIZE }, (_, index) => index);

  if (viewMode === "cards") {
    return (
      <div aria-busy="true">
        <p
          role="status"
          className="sr-only"
        >
          Loading products...
        </p>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skeletonItems.map((item) => (
            <ProductCardSkeleton key={item} />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div aria-busy="true">
      <p
        role="status"
        className="sr-only"
      >
        Loading products...
      </p>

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
            {skeletonItems.map((item) => (
              <ProductTableRowSkeleton key={item} />
            ))}
          </tbody>
        </table>
      </div>

      <ul
        aria-label="Products"
        className="flex flex-col gap-3 md:hidden"
      >
        {skeletonItems.map((item) => (
          <ProductPhoneRowSkeleton key={item} />
        ))}
      </ul>
    </div>
  );
}
