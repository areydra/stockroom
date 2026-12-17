import { SkeletonImage } from "@/components/ui/SkeletonImage";

import { ProductsListSkeleton } from "../_components/ProductsListSkeleton";
import { ProductsTopbar } from "../_components/ProductsTopbar";

export default function ProductsLoading() {
  return (
    <>
      <ProductsTopbar />
      <div className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0">
        <div
          aria-hidden="true"
          className="mt-3 md:mt-4"
        >
          <div className="flex h-11 items-center gap-3">
            <SkeletonImage className="h-11 min-w-0 flex-1 rounded-12 md:max-w-[448px]" />
            <SkeletonImage className="hidden h-11 w-40 shrink-0 rounded-12 md:block lg:w-50" />
            <SkeletonImage className="hidden h-11 w-30 shrink-0 rounded-12 md:block lg:w-45" />
            <SkeletonImage className="hidden h-11 w-24.5 shrink-0 rounded-12 md:block lg:w-40" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 md:hidden">
            <SkeletonImage className="h-11 w-26 rounded-12" />
            <SkeletonImage className="h-11 w-24.5 rounded-12" />
          </div>
        </div>
        <div className="mt-4">
          <ProductsListSkeleton />
        </div>
        <div
          aria-hidden="true"
          className="mt-4 flex h-16 items-center justify-between gap-3"
        >
          <SkeletonImage className="h-3 w-28 rounded-8" />
          <div className="flex items-center gap-1">
            <SkeletonImage className="size-8 rounded-8" />
            <SkeletonImage className="size-8 rounded-8" />
            <SkeletonImage className="size-8 rounded-8" />
            <SkeletonImage className="size-8 rounded-8" />
          </div>
        </div>
      </div>
    </>
  );
}
