import type { AvailabilityStatus } from "@/types/product.types";

import { getAvailabilityBadge } from "../_lib/availability";

import { Badge } from "./ui/Badge";

export type BadgeStockProps = {
  status: AvailabilityStatus | null;
  saving?: boolean;
  className?: string;
};

export function BadgeStock({ status, saving = false, className }: BadgeStockProps) {
  const badge = saving
    ? { label: "Saving…", tone: "neutral" as const }
    : getAvailabilityBadge(status);
  return (
    <Badge
      tone={badge.tone}
      className={className}
    >
      {badge.label}
    </Badge>
  );
}
