import type { ProductWizardStep } from "@/lib/product-wizard-schema";

export const PRODUCT_WIZARD_STEPS: readonly { step: ProductWizardStep; label: string }[] = [
  { step: 1, label: "Basic info" },
  { step: 2, label: "Pricing & stock" },
  { step: 3, label: "Shipping" },
  { step: 4, label: "Review" },
];

export function stepState(
  currentStep: ProductWizardStep,
  step: ProductWizardStep,
): "completed" | "current" | "later" {
  if (step < currentStep) return "completed";
  if (step === currentStep) return "current";
  return "later";
}
