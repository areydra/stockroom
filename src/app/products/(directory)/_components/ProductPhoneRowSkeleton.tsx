import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SkeletonText } from "@/components/ui/SkeletonText";

export function ProductPhoneRowSkeleton() {
  return (
    <li
      aria-hidden="true"
      className="flex h-24 items-center gap-3 rounded-16 bg-white p-3 shadow-sm"
    >
      <SkeletonImage className="size-14 shrink-0 rounded-12" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <SkeletonText className="block w-fit text-small font-semibold">Product name</SkeletonText>
        <SkeletonText className="block w-fit text-caption">Category · SKU-XX-0000</SkeletonText>
        <SkeletonText className="block w-fit text-small font-semibold">$000.00</SkeletonText>
      </div>
      <div className="flex w-33 shrink-0 flex-col items-end gap-1">
        <SkeletonImage className="h-5.5 w-21 rounded-8" />
        <SkeletonText className="block w-fit text-caption">00 in stock</SkeletonText>
      </div>
    </li>
  );
}
