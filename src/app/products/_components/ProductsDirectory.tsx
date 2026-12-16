"use client";

import { useAppSelector } from "@/store/typed-hooks";
import { selectViewMode } from "@/store/ui-slice";

import { useProductsQueryParams } from "../_hooks/use-products-query-params";

import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsToolbar } from "./ProductsToolbar";

export function ProductsDirectory() {
  useProductsQueryParams();
  const viewMode = useAppSelector(selectViewMode);

  return (
    <main className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0">
      <ProductsToolbar />
      <div className="mt-4">
        <ProductsListSkeleton viewMode={viewMode} />
      </div>
    </main>
  );
}
