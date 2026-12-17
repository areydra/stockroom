import type { ComponentProps } from "react";

import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

import { fieldDescribedBy } from "./field-helpers";
import { FieldHint } from "./FieldHint";

export type FieldSelectProps = Omit<ComponentProps<"select">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function FieldSelect({
  id,
  label,
  hint,
  error,
  className,
  children,
  ...props
}: FieldSelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-label text-ink-950"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, hint, error)}
          className={cn(
            "h-11 w-full appearance-none rounded-12 border bg-white px-3 pr-9 text-small text-ink-950 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none",
            error ? "border-red-500" : "border-warm-200",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <Icon
          name="chevron-down"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-500"
        />
      </div>
      <FieldHint
        id={id}
        hint={hint}
        error={error}
      />
    </div>
  );
}
