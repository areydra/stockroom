import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type SkeletonTextProps = {
  children?: ReactNode;
  className?: string;
};

export function SkeletonText({ children = "Loading", className }: SkeletonTextProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse rounded-8 bg-skeleton text-transparent motion-reduce:animate-none",
        className,
      )}
    >
      {children}
    </span>
  );
}
