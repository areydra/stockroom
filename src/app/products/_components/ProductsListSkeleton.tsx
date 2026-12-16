import { SkeletonImage } from "./ui/SkeletonImage";
import { SkeletonText } from "./ui/SkeletonText";

export type ProductsListSkeletonProps = {
  viewMode?: "table" | "cards";
};

const SKELETON_ITEMS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export function ProductsListSkeleton({ viewMode = "table" }: ProductsListSkeletonProps) {
  if (viewMode === "cards") {
    return (
      <div
        aria-busy="true"
        className="flex flex-col gap-4"
      >
        <span
          role="status"
          className="sr-only"
        >
          Loading products...
        </span>
        <ul
          aria-hidden="true"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {SKELETON_ITEMS.map((item) => (
            <li
              key={item}
              aria-hidden="true"
              className="flex h-[234px] flex-col gap-3 rounded-16 bg-white p-4 shadow-sm"
            >
              <SkeletonImage className="h-30 w-full rounded-12" />
              <SkeletonText className="w-2/3">Loading</SkeletonText>
              <SkeletonText className="text-caption">Loading</SkeletonText>
              <SkeletonText className="mt-auto w-1/3">Loading</SkeletonText>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      className="flex flex-col gap-4"
    >
      <span
        role="status"
        className="sr-only"
      >
        Loading products...
      </span>
      <ul
        aria-hidden="true"
        className="divide-y divide-warm-200 rounded-16 bg-white shadow-sm"
      >
        {SKELETON_ITEMS.map((item) => (
          <li
            key={item}
            aria-hidden="true"
            className="flex h-24 items-center gap-3 px-4 md:h-16"
          >
            <SkeletonImage className="size-14 shrink-0 rounded-12 md:size-9 md:rounded-8" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <SkeletonText className="w-40">Loading</SkeletonText>
              <SkeletonText className="w-24 text-caption">Loading</SkeletonText>
            </div>
            <SkeletonText className="hidden w-24 md:block">Loading</SkeletonText>
          </li>
        ))}
      </ul>
    </div>
  );
}
