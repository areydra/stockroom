import { cn } from "@/lib/cn";

export type SkeletonButtonProps = {
  label?: string;
  className?: string;
};

export function SkeletonButton({ label, className }: SkeletonButtonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block h-11 w-37 animate-pulse rounded-12 bg-skeleton text-transparent select-none motion-reduce:animate-none",
        className,
      )}
    >
      {label}
    </span>
  );
}
