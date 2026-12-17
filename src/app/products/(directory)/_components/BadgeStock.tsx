import { Badge } from "@/components/ui/Badge";
import { getAvailabilityBadge } from "@/lib/product-availability";
import type { AvailabilityStatus } from "@/types/product.types";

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
