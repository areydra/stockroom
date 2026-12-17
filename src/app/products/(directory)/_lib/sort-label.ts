import { SORT_OPTIONS } from "@/constants/inventory";
import type { SortValue } from "@/types/product.types";

export function sortLabelFor(value: SortValue | null): string {
  const match = SORT_OPTIONS.find((option) => option.value === value);
  return match ? match.label : "Default";
}
