import { describe, expect, it } from "vitest";

import {
  getAvailabilityBadge,
  getStockCountBadge,
  stockToAvailabilityStatus,
} from "./product-availability";

describe("getAvailabilityBadge", () => {
  it("maps the three API statuses to labels and tones", () => {
    expect(getAvailabilityBadge("In Stock")).toEqual({ label: "In stock", tone: "success" });
    expect(getAvailabilityBadge("Low Stock")).toEqual({ label: "Low stock", tone: "warning" });
    expect(getAvailabilityBadge("Out of Stock")).toEqual({
      label: "Out of stock",
      tone: "danger",
    });
  });

  it("maps any unknown or missing status to the neutral unknown badge", () => {
    for (const value of ["Backordered", "", undefined, null]) {
      expect(getAvailabilityBadge(value)).toEqual({ label: "Status unknown", tone: "neutral" });
    }
  });
});

describe("getStockCountBadge", () => {
  it("maps zero stock to out of stock", () => {
    expect(getStockCountBadge(0)).toEqual({ label: "Out of stock", tone: "danger" });
  });

  it("maps 1 to 12 to low stock", () => {
    expect(getStockCountBadge(1)).toEqual({ label: "Low stock", tone: "warning" });
    expect(getStockCountBadge(12)).toEqual({ label: "Low stock", tone: "warning" });
  });

  it("maps 13 and above to in stock", () => {
    expect(getStockCountBadge(13)).toEqual({ label: "In stock", tone: "success" });
    expect(getStockCountBadge(200)).toEqual({ label: "In stock", tone: "success" });
  });
});

describe("stockToAvailabilityStatus", () => {
  it("maps edited stock onto the API status vocabulary used by the badge", () => {
    expect(stockToAvailabilityStatus(0)).toBe("Out of Stock");
    expect(stockToAvailabilityStatus(1)).toBe("Low Stock");
    expect(stockToAvailabilityStatus(12)).toBe("Low Stock");
    expect(stockToAvailabilityStatus(13)).toBe("In Stock");
    expect(stockToAvailabilityStatus(200)).toBe("In Stock");
  });
});
