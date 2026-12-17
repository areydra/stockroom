export type StockStatusTone = "success" | "warning" | "danger" | "neutral";

import type { AvailabilityStatus } from "@/types/product.types";

export type StockBadge = {
  label: string;
  tone: StockStatusTone;
};

export const LOW_STOCK_MAX = 12;

const IN_STOCK: StockBadge = { label: "In stock", tone: "success" };
const LOW_STOCK: StockBadge = { label: "Low stock", tone: "warning" };
const OUT_OF_STOCK: StockBadge = { label: "Out of stock", tone: "danger" };
const UNKNOWN: StockBadge = { label: "Status unknown", tone: "neutral" };

export function getAvailabilityBadge(status: string | null | undefined): StockBadge {
  switch (status) {
    case "In Stock":
      return IN_STOCK;
    case "Low Stock":
      return LOW_STOCK;
    case "Out of Stock":
      return OUT_OF_STOCK;
    default:
      return UNKNOWN;
  }
}

export function getStockCountBadge(stock: number): StockBadge {
  if (stock <= 0) return OUT_OF_STOCK;
  if (stock <= LOW_STOCK_MAX) return LOW_STOCK;
  return IN_STOCK;
}

export function stockToAvailabilityStatus(stock: number): AvailabilityStatus {
  if (stock <= 0) return "Out of Stock";
  if (stock <= LOW_STOCK_MAX) return "Low Stock";
  return "In Stock";
}
