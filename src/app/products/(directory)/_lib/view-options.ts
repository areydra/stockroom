import type { SegmentedViewOption } from "@/components/ui/SegmentedView";
import type { ViewMode } from "@/store/ui-slice";

export const VIEW_OPTIONS = [
  { value: "table", label: "Table", ariaLabel: "Table view", icon: "table" },
  { value: "cards", label: "Cards", ariaLabel: "Cards view", icon: "grid" },
] as const satisfies readonly SegmentedViewOption<ViewMode>[];
