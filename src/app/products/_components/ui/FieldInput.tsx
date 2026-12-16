import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export type FieldInputProps = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function fieldDescribedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export function FieldHint({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <div className="min-h-3.5">
      {error ? (
        <p
          id={`${id}-error`}
          className="text-caption text-red-500"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="text-caption text-ink-400"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FieldInput({ id, label, hint, error, className, ...props }: FieldInputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-label text-ink-950"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        className={cn(
          "h-11 w-full rounded-12 border bg-white px-3 text-small text-ink-950 placeholder:text-ink-400 focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none",
          error ? "border-red-500" : "border-warm-300",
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
