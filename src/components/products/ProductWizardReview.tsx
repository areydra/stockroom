"use client";

import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format-price";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";

export type ProductWizardReviewProps = {
  values: ProductWizardFormValues;
  categoryLabel: string;
  onEditStep?: (step: ProductWizardStep) => void;
};

export function ProductWizardReview({
  values,
  categoryLabel,
  onEditStep,
}: ProductWizardReviewProps) {
  const price = Number(values.price);
  const variationExtra = (value: string) => (value.trim().length === 0 ? 0 : Number(value));

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-16 border border-warm-200 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-body-strong text-ink-950">1 - Basic information</h3>
          {onEditStep ? (
            <Button
              variant="ghost"
              type="button"
              aria-label="Edit basic information"
              onClick={() => onEditStep(1)}
            >
              Edit
            </Button>
          ) : null}
        </div>
        <div className="mt-4 border-t border-warm-200 pt-4">
          <dl className="grid gap-x-6 gap-y-3 md:grid-cols-2">
            <div>
              <dt className="text-caption text-ink-400">Title</dt>
              <dd className="text-small text-ink-950">{values.title}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Brand</dt>
              <dd className="text-small text-ink-950">{values.brand}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Category</dt>
              <dd className="text-small text-ink-950">{categoryLabel}</dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-caption text-ink-400">Description</dt>
              <dd className="text-small text-ink-950">{values.description}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="rounded-16 border border-warm-200 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-body-strong text-ink-950">2 - Pricing & variations</h3>
          {onEditStep ? (
            <Button
              variant="ghost"
              type="button"
              aria-label="Edit pricing and variations"
              onClick={() => onEditStep(2)}
            >
              Edit
            </Button>
          ) : null}
        </div>
        <div className="mt-4 border-t border-warm-200 pt-4">
          <dl className="grid gap-x-6 gap-y-3 md:grid-cols-3">
            <div>
              <dt className="text-caption text-ink-400">Price</dt>
              <dd className="text-small text-ink-950">{formatPrice(price)}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Stock</dt>
              <dd className="text-small text-ink-950">{values.stock}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Discount</dt>
              <dd className="text-small text-ink-950">{`${values.discount || "0"}%`}</dd>
            </div>
          </dl>
          {values.variations.length === 0 ? (
            <p className="mt-3 text-small text-ink-500">No variations</p>
          ) : (
            <div className="mt-3 overflow-hidden rounded-12 bg-warm-50">
              <div className="grid grid-cols-[1.2fr_1.5fr_1fr] px-3 py-2 text-micro tracking-wide text-ink-400 uppercase">
                <span>Variation</span>
                <span>SKU code</span>
                <span>Extra price</span>
              </div>
              {values.variations.map((variation, index) => (
                <div
                  key={`${variation.sku}-${index}`}
                  className="grid grid-cols-[1.2fr_1.5fr_1fr] border-t border-warm-200 px-3 py-2 text-small text-ink-950"
                >
                  <span>{`${variation.color} / ${variation.size}`}</span>
                  <span>{variation.sku}</span>
                  <span>{formatPrice(variationExtra(variation.extraPrice))}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-16 border border-warm-200 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-body-strong text-ink-950">3 - Shipping & supplier</h3>
          {onEditStep ? (
            <Button
              variant="ghost"
              type="button"
              aria-label="Edit shipping"
              onClick={() => onEditStep(3)}
            >
              Edit
            </Button>
          ) : null}
        </div>
        <div className="mt-4 border-t border-warm-200 pt-4">
          <dl className="grid gap-x-6 gap-y-3 md:grid-cols-4">
            <div>
              <dt className="text-caption text-ink-400">Weight</dt>
              <dd className="text-small text-ink-950">{values.weight} kg</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Width</dt>
              <dd className="text-small text-ink-950">{values.width} cm</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Height</dt>
              <dd className="text-small text-ink-950">{values.height} cm</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Depth</dt>
              <dd className="text-small text-ink-950">{values.depth} cm</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-400">Fragile handling</dt>
              <dd className="text-small text-ink-950">
                {values.requiresSpecialHandling ? "Yes" : "No"}
              </dd>
            </div>
            {values.requiresSpecialHandling ? (
              <>
                <div>
                  <dt className="text-caption text-ink-400">Hazardous material disclaimer</dt>
                  <dd className="text-small text-ink-950">
                    {values.hazardousMaterialDisclaimer ? "Checked" : "Unchecked"}
                  </dd>
                </div>
                <div className="md:col-span-3">
                  <dt className="text-caption text-ink-400">Special shipping notes</dt>
                  <dd className="text-small text-ink-950">{values.specialShippingNotes}</dd>
                </div>
              </>
            ) : null}
          </dl>
        </div>
      </section>
    </div>
  );
}
