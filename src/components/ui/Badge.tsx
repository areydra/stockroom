import type { ReactNode } from "react";

import { badgeClassName, type BadgeTone } from "./badge-classes";

export type { BadgeTone };

export type BadgeProps = {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
};

export function Badge({ tone = "neutral", children, className }: BadgeProps) {
  return <span className={badgeClassName(tone, className)}>{children}</span>;
}
