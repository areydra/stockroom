"use client";

import { useFieldArray, useFormContext } from "react-hook-form";

import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

import type { EditProductFormValues } from "../../_lib/edit-product-schema";

const VARIATION_FIELDS = [
  { key: "color", label: "Color", inputMode: "text" },
  { key: "size", label: "Size", inputMode: "text" },
  { key: "sku", label: "SKU code", inputMode: "text" },
  { key: "extraPrice", label: "Extra price", inputMode: "decimal" },
] as const;

export function VariationsField() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<EditProductFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "variations" });

  return (
    <section className="flex flex-col">
      <h3 className="text-[15px] leading-5 font-semibold text-ink-950">Variations</h3>
      <p className="mt-1.5 text-caption text-ink-400">
        One row per variation. SKU format: SKU-XXX-0000.
      </p>

      <div className="mt-4 flex flex-col gap-2.5">
        {fields.map((field, index) => {
          const rowErrors = errors.variations?.[index];
          return (
            <div
              key={field.id}
              data-variation-card
              className="rounded-16 border border-warm-200 bg-white p-3 md:p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h4 className="text-label text-ink-950">{`Variation ${index + 1}`}</h4>
                <button
                  type="button"
                  aria-label={`Remove variation ${index + 1}`}
                  onClick={() => remove(index)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-12 border border-warm-200 bg-white px-3 text-label text-ink-950 hover:bg-warm-50 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
                >
                  <Icon
                    name="trash"
                    className="size-3.5"
                  />
                  <span>Remove</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-3 lg:grid-cols-[1.1fr_1fr_2fr_1.1fr]">
                {VARIATION_FIELDS.map((fieldConfig) => {
                  const inputId = `edit-product-variation-${index}-${fieldConfig.key}`;
                  const fieldError = rowErrors?.[fieldConfig.key];
                  return (
                    <div key={fieldConfig.key}>
                      <label
                        htmlFor={inputId}
                        className="mb-1.5 block text-label text-ink-950"
                      >
                        {fieldConfig.label}
                      </label>
                      <input
                        id={inputId}
                        aria-label={`${fieldConfig.label} ${index + 1}`}
                        inputMode={fieldConfig.inputMode}
                        aria-invalid={fieldError ? true : undefined}
                        aria-describedby={fieldError ? `${inputId}-error` : undefined}
                        className={cn(
                          "h-11 w-full rounded-12 border bg-white px-3 text-small text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none",
                          fieldError ? "border-red-500" : "border-warm-200",
                        )}
                        {...register(`variations.${index}.${fieldConfig.key}`)}
                      />
                      {fieldError ? (
                        <p
                          id={`${inputId}-error`}
                          className="mt-1 text-caption text-red-500"
                        >
                          {fieldError.message}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Button
        variant="secondary"
        type="button"
        onClick={() => append({ color: "", size: "", sku: "", extraPrice: "0" })}
        className="mt-4 w-full"
      >
        <Icon
          name="plus"
          className="size-3.5"
        />
        Add variation
      </Button>
    </section>
  );
}
