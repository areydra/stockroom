"use client";

import { SegmentedView, type SegmentedViewOption } from "@/components/ui/SegmentedView";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";
import { selectViewMode, setViewMode, type ViewMode } from "@/store/ui-slice";

const VIEW_OPTIONS = [
  { value: "table", label: "Table", ariaLabel: "Table view", icon: "table" },
  { value: "cards", label: "Cards", ariaLabel: "Cards view", icon: "grid" },
] as const satisfies readonly SegmentedViewOption<ViewMode>[];

export type ViewToggleProps = {
  className?: string;
};

export function ViewToggle({ className }: ViewToggleProps) {
  const viewMode = useAppSelector(selectViewMode);
  const dispatch = useAppDispatch();

  return (
    <SegmentedView
      ariaLabel="View mode"
      options={VIEW_OPTIONS}
      value={viewMode}
      onChange={(value) => dispatch(setViewMode(value))}
      className={className}
    />
  );
}
