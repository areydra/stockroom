import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SkeletonText } from "@/components/ui/SkeletonText";

export function ProductPreviewSkeleton() {
  return (
    <div aria-busy="true">
      <p
        role="status"
        className="sr-only"
      >
        Loading product preview...
      </p>
      <div
        aria-hidden="true"
        className="flex flex-col gap-3"
      >
        <section className="rounded-16 border border-warm-200 p-4 md:p-6">
          <SkeletonText className="w-40 text-body-strong">1 - Basic information</SkeletonText>
          <div className="mt-4 border-t border-warm-200 pt-4">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
              <div>
                <SkeletonText className="w-10 text-caption">Title</SkeletonText>
                <SkeletonText className="mt-1 w-32 text-small">Product title</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-12 text-caption">Brand</SkeletonText>
                <SkeletonText className="mt-1 w-24 text-small">Brand name</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-16 text-caption">Category</SkeletonText>
                <SkeletonText className="mt-1 w-28 text-small">Category name</SkeletonText>
              </div>
              <div className="md:col-span-2">
                <SkeletonText className="w-20 text-caption">Description</SkeletonText>
                <SkeletonText className="mt-1 w-full text-small">
                  Product description placeholder text that wraps across the available width.
                </SkeletonText>
                <SkeletonText className="mt-1 w-2/3 text-small">
                  Product description placeholder text.
                </SkeletonText>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-16 border border-warm-200 p-4 md:p-6">
          <SkeletonText className="w-48 text-body-strong">
            2 - Pricing &amp; variations
          </SkeletonText>
          <div className="mt-4 border-t border-warm-200 pt-4">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-3">
              <div>
                <SkeletonText className="w-10 text-caption">Price</SkeletonText>
                <SkeletonText className="mt-1 w-20 text-small">$000.00</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-12 text-caption">Stock</SkeletonText>
                <SkeletonText className="mt-1 w-12 text-small">00</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-16 text-caption">Discount</SkeletonText>
                <SkeletonText className="mt-1 w-14 text-small">00%</SkeletonText>
              </div>
            </div>
            <SkeletonImage className="mt-3 h-24 w-full rounded-12" />
          </div>
        </section>

        <section className="rounded-16 border border-warm-200 p-4 md:p-6">
          <SkeletonText className="w-48 text-body-strong">3 - Shipping &amp; supplier</SkeletonText>
          <div className="mt-4 border-t border-warm-200 pt-4">
            <div className="grid gap-x-6 gap-y-3 md:grid-cols-4">
              <div>
                <SkeletonText className="w-12 text-caption">Weight</SkeletonText>
                <SkeletonText className="mt-1 w-16 text-small">0.0 kg</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-10 text-caption">Width</SkeletonText>
                <SkeletonText className="mt-1 w-16 text-small">00 cm</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-12 text-caption">Height</SkeletonText>
                <SkeletonText className="mt-1 w-16 text-small">00 cm</SkeletonText>
              </div>
              <div>
                <SkeletonText className="w-10 text-caption">Depth</SkeletonText>
                <SkeletonText className="mt-1 w-16 text-small">00 cm</SkeletonText>
              </div>
              <div className="md:col-span-4">
                <SkeletonText className="w-28 text-caption">Fragile handling</SkeletonText>
                <SkeletonText className="mt-1 w-20 text-small">Yes</SkeletonText>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
