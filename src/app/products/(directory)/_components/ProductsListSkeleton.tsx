import { ProductCardSkeleton } from "./ProductCardSkeleton";
import { ProductPhoneRowSkeleton } from "./ProductPhoneRowSkeleton";
import { ProductsTableHead } from "./ProductsTableHead";
import { ProductTableRowSkeleton } from "./ProductTableRowSkeleton";

export type ProductsListSkeletonProps = {
  viewMode?: "table" | "cards";
};

const SKELETON_ITEMS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export function ProductsListSkeleton({ viewMode = "table" }: ProductsListSkeletonProps) {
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
          {SKELETON_ITEMS.map((item) => (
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
            <col className="w-[35.5%] lg:w-[39%]" />
            <col className="w-[15.5%] lg:w-[21%]" />
            <col className="w-[13%] lg:w-[11%]" />
            <col className="w-[7%] lg:w-[9.7%]" />
            <col className="w-[16.3%] lg:w-[10%]" />
            <col className="w-[12.7%] lg:w-[9.3%]" />
          </colgroup>
          <ProductsTableHead />
          <tbody>
            {SKELETON_ITEMS.map((item) => (
              <ProductTableRowSkeleton key={item} />
            ))}
          </tbody>
        </table>
      </div>

      <ul
        aria-label="Products"
        className="flex flex-col gap-3 md:hidden"
      >
        {SKELETON_ITEMS.map((item) => (
          <ProductPhoneRowSkeleton key={item} />
        ))}
      </ul>
    </div>
  );
}
