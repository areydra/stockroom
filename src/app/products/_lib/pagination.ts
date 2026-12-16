import { PAGE_SIZE } from "@/constants/inventory";

export type PageWindowItem = number | "ellipsis";

export function getTotalPages(total: number, pageSize: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export type PageRange = {
  start: number;
  end: number;
};

export function getRange(page: number, total: number, pageSize: number = PAGE_SIZE): PageRange {
  if (total <= 0) return { start: 0, end: 0 };
  return {
    start: (page - 1) * pageSize + 1,
    end: Math.min(page * pageSize, total),
  };
}

export function formatRangeLabel(
  page: number,
  total: number,
  pageSize: number = PAGE_SIZE,
): string {
  if (total <= 0) return "0–0 of 0";
  const { start, end } = getRange(page, total, pageSize);
  return `${start}–${end} of ${total}`;
}

export function buildPageWindow(page: number, totalPages: number): PageWindowItem[] {
  const max = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), max);

  if (max <= 5) {
    const all: number[] = [];
    for (let index = 1; index <= max; index += 1) all.push(index);
    return all;
  }

  const pages = new Set<number>([1, max, current - 1, current, current + 1]);
  if (current <= 2) {
    pages.add(2);
    pages.add(3);
  }
  if (current >= max - 1) {
    pages.add(max - 2);
    pages.add(max - 1);
  }

  const sorted = [...pages].filter((value) => value >= 1 && value <= max).sort((a, b) => a - b);

  const window: PageWindowItem[] = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous !== 0 && value - previous > 1) window.push("ellipsis");
    window.push(value);
    previous = value;
  }
  return window;
}

export function isPreviousDisabled(page: number): boolean {
  return page <= 1;
}

export function isNextDisabled(page: number, totalPages: number): boolean {
  return page >= Math.max(1, totalPages);
}
