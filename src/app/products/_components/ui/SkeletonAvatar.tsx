import { cn } from "@/lib/cn";

export type SkeletonAvatarProps = {
  className?: string;
};

export function SkeletonAvatar({ className }: SkeletonAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse rounded-pill bg-skeleton motion-reduce:animate-none",
        className,
      )}
    />
  );
}
