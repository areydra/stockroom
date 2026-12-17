"use client";

import { useFormContext } from "react-hook-form";

import { FieldInput } from "@/components/ui/FieldInput";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";

import { VariationsField } from "./VariationsField";

export function StepPricingStock() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProductWizardFormValues>();

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-4 md:grid-cols-3">
        <div className="relative">
          <span className="pointer-events-none absolute top-[34px] left-3 text-small text-ink-500">
            $
          </span>
          <FieldInput
            id="product-wizard-price"
            label="Base price"
            hint="Required, greater than 0"
            error={errors.price?.message}
            inputMode="decimal"
            className="pl-7"
            {...register("price")}
          />
        </div>
        <FieldInput
          id="product-wizard-stock"
          label="Stock quantity"
          hint="Whole number, 0 or more"
          error={errors.stock?.message}
          inputMode="numeric"
          {...register("stock")}
        />
        <FieldInput
          id="product-wizard-discount"
          label="Discount (%)"
          hint="Optional, 0–99"
          error={errors.discount?.message}
          inputMode="decimal"
          {...register("discount")}
        />
      </div>
      <VariationsField />
    </div>
  );
}
