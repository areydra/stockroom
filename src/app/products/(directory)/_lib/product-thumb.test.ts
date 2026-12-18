import { describe, expect, it } from "vitest";

import {
  canRenderThumbnail,
  thumbBoxClassName,
  thumbInitialsClassName,
  thumbImageSize,
} from "./product-thumb";

describe("canRenderThumbnail", () => {
  it("accepts only https URLs on the DummyJSON CDN host", () => {
    expect(canRenderThumbnail("https://cdn.dummyjson.com/product-images/beauty/x.webp")).toBe(true);
    expect(canRenderThumbnail("  https://cdn.dummyjson.com/thumb.webp  ")).toBe(true);
    expect(canRenderThumbnail("https://cdn.dummyjson.com")).toBe(true);
    expect(canRenderThumbnail("http://cdn.dummyjson.com/thumb.webp")).toBe(false);
    expect(canRenderThumbnail("https://evil.example/thumb.webp")).toBe(false);
    expect(canRenderThumbnail("https://cdn.dummyjson.com.evil.example/thumb.webp")).toBe(false);
  });

  it("rejects empty, whitespace and malformed URLs", () => {
    expect(canRenderThumbnail("")).toBe(false);
    expect(canRenderThumbnail("   ")).toBe(false);
    expect(canRenderThumbnail("not a url")).toBe(false);
    expect(canRenderThumbnail("https://[")).toBe(false);
  });
});

describe("product thumb class and size helpers", () => {
  it("builds variant box classes and merges extra class names", () => {
    expect(thumbBoxClassName("row")).toContain("size-9");
    expect(thumbBoxClassName("phone")).toContain("size-14");
    expect(thumbBoxClassName("card")).toContain("h-30");
    expect(thumbBoxClassName("card")).toContain("w-full");
    expect(thumbBoxClassName("row")).toContain("bg-warm-50");
    expect(thumbBoxClassName("row", "custom-class")).toContain("custom-class");
  });

  it("builds variant initials classes", () => {
    expect(thumbInitialsClassName("row")).toContain("text-caption");
    expect(thumbInitialsClassName("phone")).toContain("text-small");
    expect(thumbInitialsClassName("card")).toContain("text-h2");
    expect(thumbInitialsClassName("row")).toContain("text-ink-400");
  });

  it("returns the responsive image size per variant", () => {
    expect(thumbImageSize("row")).toBe("36px");
    expect(thumbImageSize("phone")).toBe("56px");
    expect(thumbImageSize("card")).toBe(
      "(min-width: 1024px) 316px, (min-width: 768px) 352px, 358px",
    );
  });
});
