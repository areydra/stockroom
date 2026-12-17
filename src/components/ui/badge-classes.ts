import { cn } from "@/lib/cn";

export type BadgeTone = "success" | "warning" | "danger" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  success: "bg-green-100 text-green-500",
  warning: "bg-amber-100 text-amber-500",
  danger: "bg-red-100 text-red-500",
  neutral: "bg-warm-50 text-ink-500",
};

const baseClasses =
  "inline-flex h-5.5 min-w-21 items-center justify-center rounded-8 px-2 text-micro";

export function badgeClassName(tone: BadgeTone = "neutral", className?: string): string {
  return cn(baseClasses, toneClasses[tone], className);
}
