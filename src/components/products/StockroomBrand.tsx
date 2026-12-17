import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

export type StockroomBrandProps = {
  className?: string;
};

export function StockroomBrand({ className }: StockroomBrandProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-8 bg-ink-950 text-white"
      >
        <Icon
          name="grid"
          className="size-4"
        />
      </span>
      <span className="text-body font-bold text-ink-950">Stockroom</span>
    </div>
  );
}
