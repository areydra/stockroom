import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SkeletonText } from "@/components/ui/SkeletonText";

export function ProductTableRowSkeleton() {
  return (
    <tr
      aria-hidden="true"
      className="h-16 border-t border-warm-200"
    >
      <td className="px-4">
        <div className="flex min-w-0 items-center gap-3">
          <SkeletonImage className="size-9 shrink-0 rounded-8" />
          <div className="min-w-0 flex-1">
            <SkeletonText className="block w-fit text-small font-semibold">
              Product name placeholder
            </SkeletonText>
            <SkeletonText className="block w-fit text-caption">SKU-XX-0000</SkeletonText>
          </div>
        </div>
      </td>
      <td className="px-4">
        <SkeletonText className="block w-fit text-small">Category placeholder</SkeletonText>
      </td>
      <td className="px-4">
        <SkeletonText className="block w-fit text-small font-semibold whitespace-nowrap">
          $000.00
        </SkeletonText>
      </td>
      <td className="px-4">
        <SkeletonText className="block w-fit text-small font-medium">00</SkeletonText>
      </td>
      <td className="px-4">
        <SkeletonImage className="h-5.5 w-21 rounded-8" />
      </td>
      <td className="px-4" />
    </tr>
  );
}
