"use client";

import { SegmentedView } from "@/components/ui/SegmentedView";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";
import { selectViewMode, setViewMode } from "@/store/ui-slice";

import { VIEW_OPTIONS } from "../_lib/view-options";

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
