import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "ghost" | "danger";
export type ButtonSize = "regular" | "compact";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-ink-950 text-white hover:bg-ink-800",
  secondary: "border border-warm-200 bg-white text-ink-950 hover:bg-warm-50",
  quiet: "bg-transparent text-ink-950 hover:bg-warm-100",
  ghost: "bg-transparent text-coral-600 hover:bg-coral-100",
  danger: "bg-red-500 text-white hover:bg-red-500/90",
};

const sizeClasses: Record<ButtonSize, string> = {
  regular: "h-11 rounded-12 px-6 text-small font-semibold",
  compact: "h-9 rounded-12 px-4 text-label",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "primary",
  size = "regular",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
