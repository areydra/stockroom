import { describe, expect, it } from "vitest";

import { SORT_OPTIONS } from "@/constants/inventory";
import type { SortValue } from "@/types/product.types";

import { sortLabelFor } from "./sort-label";

describe("sortLabelFor", () => {
  it("returns the configured label for every sort option value", () => {
    for (const option of SORT_OPTIONS) {
      expect(sortLabelFor(option.value), String(option.value)).toBe(option.label);
    }
    expect(sortLabelFor("price_asc")).toBe("Price: low → high");
    expect(sortLabelFor("title_desc")).toBe("Name: Z → A");
  });

  it("falls back to Default for null and unrecognised runtime values", () => {
    expect(sortLabelFor(null)).toBe("Default");
    expect(sortLabelFor("stale" as SortValue)).toBe("Default");
  });
});
