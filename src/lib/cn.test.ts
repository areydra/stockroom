import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it("keeps the transparent text colour alongside a custom text size token", () => {
    const result = cn("text-transparent text-caption");

    expect(result).toContain("text-transparent");
    expect(result).toContain("text-caption");
  });

  it("keeps a variant text colour alongside a custom text size token", () => {
    const result = cn("bg-ink-950 text-white", "text-small font-semibold");

    expect(result).toContain("text-white");
    expect(result).toContain("text-small");
  });

  it("still lets a later colour override an earlier one", () => {
    expect(cn("text-ink-500 text-ink-950")).toBe("text-ink-950");
    expect(cn("text-transparent", "text-white")).toBe("text-white");
  });

  it("still lets a later custom size override an earlier one", () => {
    expect(cn("text-caption text-small")).toBe("text-small");
  });

  it("lets a later custom radius override an earlier one", () => {
    expect(cn("rounded-16 rounded-12")).toBe("rounded-12");
  });

  it("keeps responsive height variants distinct", () => {
    expect(cn("h-24 md:h-16")).toBe("h-24 md:h-16");
  });
});
