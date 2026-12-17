import * as yup from "yup";

import { PRODUCT_DRAFT_SCHEMA_VERSION, PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import type { ProductWizardFormValues, ProductWizardStep } from "@/lib/product-wizard-schema";
import type { ProductDraft } from "@/store/product-draft-slice";

export { PRODUCT_DRAFT_STORAGE_KEY };

const variationRowSchema = yup.object({
  color: yup.string().defined(),
  size: yup.string().defined(),
  sku: yup.string().defined(),
  extraPrice: yup.string().defined(),
});

const formValuesSchema = yup.object({
  title: yup.string().defined(),
  brand: yup.string().defined(),
  category: yup.string().defined(),
  description: yup.string().defined(),
  price: yup.string().defined(),
  stock: yup.string().defined(),
  discount: yup.string().defined(),
  variations: yup.array().of(variationRowSchema).defined(),
  weight: yup.string().defined(),
  width: yup.string().defined(),
  height: yup.string().defined(),
  depth: yup.string().defined(),
  requiresSpecialHandling: yup.boolean().defined(),
  hazardousMaterialDisclaimer: yup.boolean().defined(),
  specialShippingNotes: yup.string().defined(),
});

export const productDraftStorageSchema = yup.object({
  schemaVersion: yup.number().defined().oneOf([PRODUCT_DRAFT_SCHEMA_VERSION]),
  values: formValuesSchema.defined(),
  currentStep: yup.number().defined().oneOf([1, 2, 3, 4]),
  savedAt: yup.string().defined(),
});

function parseDraft(raw: string): ProductDraft | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }

  try {
    const validated = productDraftStorageSchema.validateSync(parsed, { strict: true });
    return {
      schemaVersion: PRODUCT_DRAFT_SCHEMA_VERSION,
      values: validated.values as ProductWizardFormValues,
      currentStep: validated.currentStep as ProductWizardStep,
      savedAt: validated.savedAt,
    };
  } catch {
    return null;
  }
}

export function readProductDraft(): ProductDraft | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY);
    if (raw === null) return null;

    const draft = parseDraft(raw);
    if (draft === null) {
      clearProductDraft();
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function writeProductDraft(draft: ProductDraft): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(PRODUCT_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage quota or private mode: the in-memory draft still works for this visit.
  }
}

export function clearProductDraft(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(PRODUCT_DRAFT_STORAGE_KEY);
  } catch {
    // Storage is unavailable; there is nothing to clear.
  }
}
