import { AxeBuilder } from "@axe-core/playwright";
import { expect } from "@playwright/test";

import type { Page } from "@playwright/test";

type ContrastNode = {
  any?: readonly { data?: unknown }[];
  target?: unknown;
};

type ContrastData = {
  fgColor?: string;
  bgColor?: string;
};

const APPROVED_CONTRAST_PAIRS: ReadonlySet<string> = new Set([
  "#8f8f99 on #ffffff",
  "#8f8f99 on #f7f7f5",
  "#8f8f99 on #f4f4f2",
  "#d4441c on #fdede7",
  "#1b7f4b on #e3f5ea",
]);

function normalizeHex(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(trimmed)) {
    const [red, green, blue] = trimmed.slice(1);
    return `#${red}${red}${green}${green}${blue}${blue}`;
  }
  return trimmed;
}

function isApprovedC1BNode(node: ContrastNode): boolean {
  return (
    node.any?.some((item) => {
      const data = item.data as ContrastData | undefined;
      if (typeof data?.fgColor !== "string" || typeof data.bgColor !== "string") return false;
      return APPROVED_CONTRAST_PAIRS.has(
        `${normalizeHex(data.fgColor)} on ${normalizeHex(data.bgColor)}`,
      );
    }) ?? false
  );
}

export type AxeScope = {
  include?: string;
};

export async function expectAxeClean(page: Page, scope: AxeScope = {}): Promise<void> {
  // Let dialog/menu/drawer fade animations finish so axe measures settled computed colors.
  await page.waitForTimeout(320);
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  if (scope.include) builder = builder.include(scope.include);

  const results = await builder.analyze();
  const blocking = results.violations.flatMap((violation) => {
    if (violation.impact !== "serious" && violation.impact !== "critical") return [];
    if (violation.id !== "color-contrast") return [violation];

    const nodes = violation.nodes.filter((node) => !isApprovedC1BNode(node));
    return nodes.length > 0 ? [{ ...violation, nodes }] : [];
  });

  expect(blocking, `Axe violations: ${JSON.stringify(blocking, null, 2)}`).toEqual([]);
}
