import { ValidationError } from "yup";

import {
  basicInfoSchema,
  pricingStockSchema,
  productWizardSchema,
  shippingSchema,
} from "@/lib/product-wizard-schema";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";

import { VARIATION_KEYS } from "./product-wizard-variations";

import type { Path } from "react-hook-form";
import type { AnyObjectSchema } from "yup";

export const PRODUCT_WIZARD_STEP_FIELDS: Record<
  ProductWizardStep,
  readonly Path<ProductWizardFormValues>[]
> = {
  1: ["title", "brand", "category", "description"],
  2: ["price", "stock", "discount", "variations"],
  3: [
    "weight",
    "width",
    "height",
    "depth",
    "requiresSpecialHandling",
    "hazardousMaterialDisclaimer",
    "specialShippingNotes",
  ],
  4: [],
};

const STEP_SCHEMAS: Record<1 | 2 | 3, AnyObjectSchema> = {
  1: basicInfoSchema,
  2: pricingStockSchema,
  3: shippingSchema,
};

export type ValidationIssue = {
  path: Path<ProductWizardFormValues>;
  message: string;
};

function normalizeErrorPath(path: string): string {
  return path.replace(/\[(\d+)\]/g, ".$1");
}

function collectValidationIssues(
  schema: AnyObjectSchema,
  values: ProductWizardFormValues,
): ValidationIssue[] {
  try {
    schema.validateSync(values, { abortEarly: false });
    return [];
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    const errors = error.inner.length > 0 ? error.inner : [error];
    const issues: ValidationIssue[] = [];
    const seen = new Set<string>();

    for (const entry of errors) {
      const rawPath = entry.path;
      if (typeof rawPath !== "string" || rawPath.length === 0) continue;
      const path = normalizeErrorPath(rawPath);
      if (seen.has(path)) continue;
      seen.add(path);
      issues.push({ path: path as Path<ProductWizardFormValues>, message: entry.message });
    }

    return issues;
  }
}

export function collectStepValidationIssues(
  step: 1 | 2 | 3,
  values: ProductWizardFormValues,
): ValidationIssue[] {
  return collectValidationIssues(STEP_SCHEMAS[step], values);
}

export function collectWizardValidationIssues(values: ProductWizardFormValues): ValidationIssue[] {
  return collectValidationIssues(productWizardSchema, values);
}

export function firstInvalidPath(
  step: ProductWizardStep,
  issues: readonly ValidationIssue[],
  rows: ProductWizardFormValues["variations"],
): Path<ProductWizardFormValues> | null {
  const invalidPaths = new Set(issues.map((issue) => issue.path));

  for (const field of PRODUCT_WIZARD_STEP_FIELDS[step]) {
    if (field === "variations") {
      for (let index = 0; index < rows.length; index += 1) {
        for (const key of VARIATION_KEYS) {
          const path = `variations.${index}.${key}` as Path<ProductWizardFormValues>;
          if (invalidPaths.has(path)) return path;
        }
      }
      if (invalidPaths.has("variations")) return "variations";
      continue;
    }
    if (invalidPaths.has(field)) return field;
  }

  return null;
}
