import { describe, expect, it } from "vitest";

import { formatPrice } from "./format-price";

describe("formatPrice", () => {
  it("formats USD with two decimals and no thousands separator below 1000", () => {
    expect(formatPrice(9.99)).toBe("$9.99");
    expect(formatPrice(0)).toBe("$0.00");
  });

  it("groups thousands and keeps two decimals", () => {
    expect(formatPrice(1199)).toBe("$1,199.00");
    expect(formatPrice(12345.5)).toBe("$12,345.50");
  });
});
