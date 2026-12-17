import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SkeletonText } from "@/components/ui/SkeletonText";

export function ProductCardSkeleton() {
  return (
    <li
      aria-hidden="true"
      className="flex min-h-[234px] flex-col rounded-16 bg-white p-4 shadow-sm"
    >
      <SkeletonImage className="h-30 w-full rounded-12" />
      <SkeletonText className="mt-3 block w-fit text-small font-semibold">
        Product title placeholder
      </SkeletonText>
      <SkeletonText className="block w-fit text-caption font-medium">Category name</SkeletonText>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <SkeletonText className="block w-fit text-body font-bold">$000.00</SkeletonText>
        <SkeletonImage className="h-5.5 w-21 rounded-8" />
      </div>
    </li>
  );
}
