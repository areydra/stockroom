import { describe, expect, it } from "vitest";

import { getMonogram } from "./monogram";

describe("getMonogram", () => {
  it("uses the first letters of the first two words", () => {
    expect(getMonogram("Essence Mascara Lash Princess")).toBe("EM");
    expect(getMonogram("Apple iPhone 15 Pro")).toBe("AI");
  });

  it("skips purely numeric tokens when choosing the two words", () => {
    expect(getMonogram("15 Pro Max")).toBe("PM");
    expect(getMonogram("Essence 15 Mascara")).toBe("EM");
  });

  it("uses two letters for a single word", () => {
    expect(getMonogram("Apple")).toBe("AP");
    expect(getMonogram("  Apple  ")).toBe("AP");
  });

  it("returns uppercase letters whatever the input case", () => {
    expect(getMonogram("essence mascara")).toBe("EM");
  });

  it("falls back to the first two characters when every token is numeric", () => {
    expect(getMonogram("12345")).toBe("12");
  });

  it("returns an empty string for an empty title", () => {
    expect(getMonogram("")).toBe("");
    expect(getMonogram("   ")).toBe("");
  });
});
