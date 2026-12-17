"use client";

import { useEffect } from "react";

import { useFormContext } from "react-hook-form";

import { FieldCheckbox } from "@/components/ui/FieldCheckbox";
import { FieldInput } from "@/components/ui/FieldInput";
import { FieldTextarea } from "@/components/ui/FieldTextarea";

import type { EditProductFormValues } from "../../_lib/edit-product-schema";

export function StepShipping() {
  const {
    register,
    watch,
    clearErrors,
    formState: { errors },
  } = useFormContext<EditProductFormValues>();
  const requiresSpecialHandling = watch("requiresSpecialHandling");

  useEffect(
    function clearHiddenConditionalErrors() {
      if (!requiresSpecialHandling) {
        clearErrors(["hazardousMaterialDisclaimer", "specialShippingNotes"]);
      }
    },
    [requiresSpecialHandling, clearErrors],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        <FieldInput
          id="edit-product-weight"
          label="Weight (kg)"
          hint="Required, greater than 0"
          error={errors.weight?.message}
          inputMode="decimal"
          {...register("weight")}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <FieldInput
          id="edit-product-width"
          label="Width (cm)"
          hint="Required, greater than 0"
          error={errors.width?.message}
          inputMode="decimal"
          {...register("width")}
        />
        <FieldInput
          id="edit-product-height"
          label="Height (cm)"
          hint="Required, greater than 0"
          error={errors.height?.message}
          inputMode="decimal"
          {...register("height")}
        />
        <FieldInput
          id="edit-product-depth"
          label="Depth (cm)"
          hint="Required, greater than 0"
          error={errors.depth?.message}
          inputMode="decimal"
          {...register("depth")}
        />
      </div>

      <FieldCheckbox
        id="edit-product-fragile"
        label="Requires special fragile handling"
        hint="Hazardous declaration and shipping notes become mandatory"
        error={errors.requiresSpecialHandling?.message}
        {...register("requiresSpecialHandling")}
      />

      {requiresSpecialHandling ? (
        <div className="flex flex-col gap-3 rounded-16 border border-warm-200 bg-warm-50 p-4">
          <p className="text-micro tracking-wide text-ink-500 uppercase">
            SPECIAL HANDLING · REQUIRED BECAUSE FRAGILE IS CHECKED
          </p>
          <FieldCheckbox
            id="edit-product-hazardous"
            label="Hazardous material disclaimer"
            hint="Required when special handling is on"
            error={errors.hazardousMaterialDisclaimer?.message}
            {...register("hazardousMaterialDisclaimer")}
          />
          <FieldTextarea
            id="edit-product-notes"
            label="Special shipping notes"
            hint="Minimum 10 characters"
            error={errors.specialShippingNotes?.message}
            {...register("specialShippingNotes")}
          />
        </div>
      ) : null}
    </div>
  );
}
