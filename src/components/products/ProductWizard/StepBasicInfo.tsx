"use client";

import { Controller, useFormContext } from "react-hook-form";

import { FieldInput } from "@/components/ui/FieldInput";
import { FieldTextarea } from "@/components/ui/FieldTextarea";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";

import { CategoryField } from "./CategoryField";

export function StepBasicInfo() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProductWizardFormValues>();

  return (
    <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <FieldInput
          id="product-wizard-title"
          label="Product title"
          hint="3–100 characters"
          error={errors.title?.message}
          {...register("title")}
        />
      </div>
      <FieldInput
        id="product-wizard-brand"
        label="Brand"
        error={errors.brand?.message}
        {...register("brand")}
      />
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState }) => (
          <CategoryField
            id="product-wizard-category"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            triggerRef={field.ref}
            error={fieldState.error?.message}
          />
        )}
      />
      <div className="md:col-span-2">
        <FieldTextarea
          id="product-wizard-description"
          label="Description"
          hint="Minimum 20 characters"
          error={errors.description?.message}
          rows={3}
          className="h-[84px] min-h-[84px]"
          {...register("description")}
        />
      </div>
    </div>
  );
}
