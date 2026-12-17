"use client";

import { useEffect, useRef } from "react";

import { useFieldArray, useFormContext } from "react-hook-form";

import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { FieldInput } from "@/components/ui/FieldInput";
import { cn } from "@/lib/cn";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";

const VARIATION_FIELDS = [
  { key: "color", label: "Color", inputMode: "text" },
  { key: "size", label: "Size", inputMode: "text" },
  { key: "sku", label: "SKU code", inputMode: "text" },
  { key: "extraPrice", label: "Extra price", inputMode: "decimal" },
] as const;

const FIELD_WRAPPER_CLASSES = "min-w-0 [&_label]:lg:sr-only";

export function VariationsField() {
  const {
    control,
    register,
    setFocus,
    formState: { errors },
  } = useFormContext<ProductWizardFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "variations" });
  const pendingFocusIndexRef = useRef<number | null>(null);

  useEffect(
    function focusNewVariationColor() {
      const index = pendingFocusIndexRef.current;
      if (index === null || index >= fields.length) return;
      pendingFocusIndexRef.current = null;
      setFocus(`variations.${index}.color`);
    },
    [fields.length, setFocus],
  );

  function addVariation() {
    const nextIndex = fields.length;
    pendingFocusIndexRef.current = nextIndex;
    append({ color: "", size: "", sku: "", extraPrice: "0" });
  }

  return (
    <section className="flex flex-col">
      <h3 className="text-body-strong text-ink-950">Variations</h3>
      <p className="mt-1.5 text-caption text-ink-400">
        One row per variation. SKU format: SKU-XXX-0000, duplicate codes are rejected.
      </p>

      {fields.length > 0 ? (
        <div
          aria-hidden="true"
          className="mt-4 hidden lg:grid lg:grid-cols-[190px_160px_374px_164px_36px] lg:gap-x-3"
        >
          <span className="text-micro text-ink-400 uppercase">COLOR</span>
          <span className="text-micro text-ink-400 uppercase">SIZE</span>
          <span className="text-micro text-ink-400 uppercase">SKU CODE</span>
          <span className="text-micro text-ink-400 uppercase">EXTRA PRICE</span>
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-3 lg:gap-2">
        {fields.map((field, index) => {
          const rowErrors = errors.variations?.[index];
          return (
            <div
              key={field.id}
              data-variation-card
              className={cn(
                "relative rounded-12 border border-warm-200 bg-white p-3",
                "md:grid md:grid-cols-2 md:gap-x-3 md:gap-y-3",
                "lg:grid-cols-[190px_160px_374px_164px_36px] lg:items-start lg:gap-x-3 lg:gap-y-0 lg:rounded-none lg:border-0 lg:p-0",
              )}
            >
              {VARIATION_FIELDS.map((fieldConfig) => {
                const inputId = `product-wizard-variation-${index}-${fieldConfig.key}`;
                const fieldError = rowErrors?.[fieldConfig.key];
                return (
                  <div
                    key={fieldConfig.key}
                    className={cn(
                      FIELD_WRAPPER_CLASSES,
                      fieldConfig.key === "sku" && "md:col-span-2 lg:col-span-1",
                    )}
                  >
                    <FieldInput
                      id={inputId}
                      label={fieldConfig.label}
                      aria-label={`${fieldConfig.label} ${index + 1}`}
                      error={fieldError?.message}
                      inputMode={fieldConfig.inputMode}
                      {...register(`variations.${index}.${fieldConfig.key}`)}
                    />
                  </div>
                );
              })}
              <button
                type="button"
                aria-label={`Remove variation ${index + 1}`}
                onClick={() => remove(index)}
                className="absolute top-3 right-3 inline-flex size-11 cursor-pointer items-center justify-center rounded-12 text-ink-500 hover:bg-warm-50 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none md:static md:justify-self-end lg:mt-1 lg:ml-1 lg:size-9"
              >
                <Icon
                  name="trash"
                  className="size-4"
                />
              </button>
            </div>
          );
        })}
      </div>

      <Button
        variant="secondary"
        type="button"
        onClick={addVariation}
        className="mt-5 w-full md:w-[180px]"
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
