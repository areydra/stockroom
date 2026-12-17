import { cn } from "@/lib/cn";

export type SkeletonButtonProps = {
  className?: string;
};

export function SkeletonButton({ className }: SkeletonButtonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block h-11 w-37 animate-pulse rounded-12 bg-skeleton motion-reduce:animate-none",
        className,
      )}
    />
  );
}
