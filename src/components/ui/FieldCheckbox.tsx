import type { ComponentProps } from "react";

import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

import { FieldHint } from "./FieldHint";

export type FieldCheckboxProps = Omit<ComponentProps<"input">, "id" | "type"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function FieldCheckbox({ id, label, hint, error, className, ...props }: FieldCheckboxProps) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(
            "peer size-5 shrink-0 cursor-pointer appearance-none rounded-8 border border-warm-200 bg-white checked:border-coral-500 checked:bg-coral-500 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
        />
        <Icon
          name="check"
          className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 stroke-2 text-white opacity-0 peer-checked:opacity-100"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
        <label
          htmlFor={id}
          className="text-small font-medium text-ink-950"
        >
          {label}
        </label>
        <FieldHint
          id={id}
          hint={hint}
          error={error}
        />
      </div>
    </div>
  );
}
