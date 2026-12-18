import { describe, expect, it } from "vitest";

import type { ProductWizardStep } from "@/lib/product-wizard-schema";

import { PRODUCT_WIZARD_STEPS, stepState } from "./product-wizard-steps";

describe("product-wizard-steps", () => {
  it("publishes the four numbered step labels", () => {
    expect(PRODUCT_WIZARD_STEPS).toEqual([
      { step: 1, label: "Basic info" },
      { step: 2, label: "Pricing & stock" },
      { step: 3, label: "Shipping" },
      { step: 4, label: "Review" },
    ]);
  });

  it("classifies completed, current and later steps", () => {
    const steps: ProductWizardStep[] = [1, 2, 3, 4];

    expect(steps.map((step) => stepState(1, step))).toEqual(["current", "later", "later", "later"]);
    expect(steps.map((step) => stepState(2, step))).toEqual([
      "completed",
      "current",
      "later",
      "later",
    ]);
    expect(steps.map((step) => stepState(3, step))).toEqual([
      "completed",
      "completed",
      "current",
      "later",
    ]);
    expect(steps.map((step) => stepState(4, step))).toEqual([
      "completed",
      "completed",
      "completed",
      "current",
    ]);
  });
});
