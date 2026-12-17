"use client";

import { Icon } from "@/components/Icon";
import type { ProductWizardFormMode } from "@/components/products/ProductWizardForm";
import type { ProductWizardStep } from "@/lib/product-wizard-schema";

export type ProductWizardStepperProps = {
  currentStep: ProductWizardStep;
  mode: ProductWizardFormMode;
};

const STEPS: readonly { step: ProductWizardStep; label: string }[] = [
  { step: 1, label: "Basic info" },
  { step: 2, label: "Pricing & stock" },
  { step: 3, label: "Shipping" },
  { step: 4, label: "Review" },
];

function stepState(
  currentStep: ProductWizardStep,
  step: ProductWizardStep,
): "completed" | "current" | "later" {
  if (step < currentStep) return "completed";
  if (step === currentStep) return "current";
  return "later";
}

export function ProductWizardStepper({ currentStep, mode }: ProductWizardStepperProps) {
  const current = STEPS.find((item) => item.step === currentStep);

  return (
    <>
      <ol
        aria-label={mode === "create" ? "Product steps" : "Edit steps"}
        className="hidden h-7 w-full max-w-[720px] items-center gap-3 md:flex"
      >
        {STEPS.map((item) => {
          const state = stepState(currentStep, item.step);
          return (
            <li
              key={item.step}
              data-step-state={state}
              aria-current={state === "current" ? "step" : undefined}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <span
                data-step={item.step}
                className={
                  state === "completed"
                    ? "flex size-7 shrink-0 items-center justify-center rounded-pill bg-coral-100 text-coral-600"
                    : state === "current"
                      ? "flex size-7 shrink-0 items-center justify-center rounded-pill bg-ink-950 text-label text-white before:content-[attr(data-step)]"
                      : "flex size-7 shrink-0 items-center justify-center rounded-pill border border-warm-200 bg-white text-label text-ink-500 before:content-[attr(data-step)]"
                }
              >
                {state === "completed" ? (
                  <Icon
                    name="check"
                    className="size-3.5"
                  />
                ) : null}
              </span>
              <span
                className={
                  state === "current"
                    ? "truncate text-small font-semibold text-ink-950"
                    : state === "completed"
                      ? "truncate text-small font-medium text-ink-950"
                      : "truncate text-small font-medium text-ink-500"
                }
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <p className="text-label text-ink-950">{`Step ${currentStep} of 4`}</p>
          <p className="text-label font-medium tracking-normal text-ink-500">{current?.label}</p>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-pill bg-warm-200">
          <div
            className="h-full rounded-pill bg-ink-950"
            style={{ width: `${currentStep * 25}%` }}
          />
        </div>
      </div>
    </>
  );
}
