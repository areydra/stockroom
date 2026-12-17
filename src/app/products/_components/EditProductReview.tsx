"use client";

import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format-price";

import type { EditProductFormValues, EditStep } from "../_lib/edit-product-schema";

export type EditProductReviewProps = {
  values: EditProductFormValues;
  categoryLabel: string;
  onEditStep: (step: EditStep) => void;
};

export function EditProductReview({ values, categoryLabel, onEditStep }: EditProductReviewProps) {
  const price = Number(values.price);
  const variationExtra = (value: string) => (value.trim().length === 0 ? 0 : Number(value));

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-16 border border-warm-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-h3 text-ink-950">1 - Basic information</h3>
          <Button
            variant="ghost"
            size="compact"
            onClick={() => onEditStep(1)}
          >
            Edit
          </Button>
        </div>
        <dl className="mt-3 grid gap-2 md:grid-cols-2">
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
      </section>

      <section className="rounded-16 border border-warm-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-h3 text-ink-950">2 - Pricing & variations</h3>
          <Button
            variant="ghost"
            size="compact"
            onClick={() => onEditStep(2)}
          >
            Edit
          </Button>
        </div>
        <dl className="mt-3 grid gap-2 md:grid-cols-3">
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
      </section>

      <section className="rounded-16 border border-warm-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-h3 text-ink-950">3 - Shipping & supplier</h3>
          <Button
            variant="ghost"
            size="compact"
            onClick={() => onEditStep(3)}
          >
            Edit
          </Button>
        </div>
        <dl className="mt-3 grid gap-2 md:grid-cols-4">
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
      </section>
    </div>
  );
}
