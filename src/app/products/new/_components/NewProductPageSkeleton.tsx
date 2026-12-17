import { FieldHint } from "@/components/ui/FieldHint";
import { SkeletonButton } from "@/components/ui/SkeletonButton";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { PRODUCT_WIZARD_STEPS } from "@/lib/product-wizard-steps";

export function NewProductPageSkeleton() {
  return (
    <>
      <p
        role="status"
        className="sr-only"
      >
        Loading product draft…
      </p>

      <div className="mt-3.5 md:mt-4 lg:mt-6">
        <ol
          aria-label="Product steps"
          className="hidden h-7 w-full max-w-[720px] items-center gap-3 md:flex"
        >
          {PRODUCT_WIZARD_STEPS.map(({ label }) => (
            <li
              key={label}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <SkeletonImage className="size-7 shrink-0 rounded-pill" />
              <span className="truncate text-small font-medium text-ink-500">{label}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-2 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <SkeletonText className="text-label">Step 1 of 4</SkeletonText>
            <SkeletonText className="text-label font-medium tracking-normal">
              Basic info
            </SkeletonText>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-pill bg-warm-200">
            <SkeletonImage className="h-full w-1/4 rounded-pill" />
          </div>
        </div>
      </div>

      <form
        noValidate
        className="mt-4 md:mt-5 lg:mt-4"
      >
        <div className="rounded-16 border border-warm-200 bg-white p-4 md:p-6">
          <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label
                htmlFor="product-wizard-title"
                className="text-label text-ink-950"
              >
                Product title
              </label>
              <SkeletonImage className="h-11 w-full rounded-12" />
              <FieldHint
                id="product-wizard-title"
                hint="3–100 characters"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="product-wizard-brand"
                className="text-label text-ink-950"
              >
                Brand
              </label>
              <SkeletonImage className="h-11 w-full rounded-12" />
              <FieldHint id="product-wizard-brand" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="product-wizard-category"
                className="text-label text-ink-950"
              >
                Category
              </label>
              <SkeletonImage className="h-11 w-full rounded-12" />
              <FieldHint id="product-wizard-category" />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label
                htmlFor="product-wizard-description"
                className="text-label text-ink-950"
              >
                Description
              </label>
              <SkeletonImage className="h-[84px] w-full rounded-12" />
              <FieldHint
                id="product-wizard-description"
                hint="Minimum 20 characters"
              />
            </div>
          </div>
        </div>
        <div className="mt-4 md:mt-5">
          <div className="flex flex-col-reverse gap-4 md:flex-row md:justify-end md:gap-3">
            <SkeletonButton
              label="Continue"
              className="w-full text-small font-semibold md:w-[148px]"
            />
          </div>
        </div>
      </form>
    </>
  );
}
