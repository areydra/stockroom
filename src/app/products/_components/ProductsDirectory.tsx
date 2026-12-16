"use client";

import { ProductsListSkeleton } from "./ProductsListSkeleton";

export function ProductsDirectory() {
  return (
    <main className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0">
      <div className="mt-3 md:mt-4">
        <ProductsListSkeleton />
      </div>
    </main>
  );
}
