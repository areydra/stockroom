"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";

import { productWizardSchema } from "@/lib/product-wizard-schema";
import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";

import type { Resolver, UseFormReturn } from "react-hook-form";

export type ProductWizardMode = "create" | "edit";

export type UseProductWizardFormInput = {
  mode: ProductWizardMode;
  defaultValues: ProductWizardFormValues;
};

export function useProductWizardForm({
  defaultValues,
}: UseProductWizardFormInput): UseFormReturn<ProductWizardFormValues> {
  return useForm<ProductWizardFormValues>({
    defaultValues,
    resolver: yupResolver(productWizardSchema) as unknown as Resolver<ProductWizardFormValues>,
    mode: "onSubmit",
    shouldFocusError: false,
  });
}

export function useProductWizardCategory(methods: UseFormReturn<ProductWizardFormValues>): string {
  return methods.watch("category");
}
