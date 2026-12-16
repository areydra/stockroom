import { cn } from "@/lib/cn";

export type SkeletonImageProps = {
  className?: string;
};

export function SkeletonImage({ className }: SkeletonImageProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse rounded-12 bg-skeleton motion-reduce:animate-none",
        className,
      )}
    />
  );
}
