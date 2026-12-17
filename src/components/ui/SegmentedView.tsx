"use client";

import { Icon, type IconName } from "@/components/Icon";
import { cn } from "@/lib/cn";

export type SegmentedViewOption<T extends string> = {
  value: T;
  label: string;
  ariaLabel: string;
  icon?: IconName;
};

export type SegmentedViewProps<T extends string> = {
  ariaLabel: string;
  options: readonly SegmentedViewOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

export function SegmentedView<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  className,
}: SegmentedViewProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-11 w-24.5 items-center gap-1 rounded-12 bg-warm-200 p-1 lg:w-40 lg:gap-2",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={option.ariaLabel}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-9 flex-1 items-center justify-center gap-2 rounded-8 text-label font-medium transition-colors focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none",
              active ? "bg-white font-semibold text-ink-950" : "text-ink-500 hover:text-ink-950",
            )}
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                className="size-4"
              />
            ) : null}
            <span className="hidden lg:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
