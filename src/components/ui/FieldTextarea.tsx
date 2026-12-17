import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

import { fieldDescribedBy } from "./field-helpers";
import { FieldHint } from "./FieldHint";

export type FieldTextareaProps = Omit<ComponentProps<"textarea">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function FieldTextarea({
  id,
  label,
  hint,
  error,
  className,
  rows = 3,
  ...props
}: FieldTextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-label text-ink-950"
      >
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        className={cn(
          "min-h-23 w-full resize-y rounded-12 border bg-white px-3 py-2 text-small text-ink-950 placeholder:text-ink-400 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none",
          error ? "border-red-500" : "border-warm-200",
          className,
        )}
        {...props}
      />
      <FieldHint
        id={id}
        hint={hint}
        error={error}
      />
    </div>
  );
}
