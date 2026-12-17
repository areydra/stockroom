import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductThumb } from "./ProductThumb";

const CDN_THUMB = "https://cdn.dummyjson.com/product-images/beauty/x/thumbnail.webp";

describe("ProductThumb", () => {
  it("renders an image with empty alt inside the reserved box for a cdn thumbnail", () => {
    const view = render(
      <ProductThumb
        variant="row"
        title="Essence Mascara Lash Princess"
        thumbnail={CDN_THUMB}
      />,
    );
    const img = view.container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("alt")).toBe("");
    const box = view.container.firstElementChild as HTMLElement;
    expect(box.className).toContain("size-9");
    expect(box.className).toContain("bg-warm-50");
    expect(view.container.textContent).not.toContain("EM");
  });

  it("falls back to the monogram for empty or foreign-host thumbnails", () => {
    const view = render(
      <ProductThumb
        variant="row"
        title="Essence Mascara Lash Princess"
        thumbnail=""
      />,
    );
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.textContent).toBe("EM");

    view.rerender(
      <ProductThumb
        variant="row"
        title="Apple iPhone 15 Pro"
        thumbnail="https://example.com/img.jpg"
      />,
    );
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.textContent).toBe("AI");

    view.rerender(
      <ProductThumb
        variant="row"
        title="Apple"
        thumbnail=""
      />,
    );
    expect(view.container.textContent).toBe("AP");
  });

  it("switches to the monogram when the image errors", () => {
    const view = render(
      <ProductThumb
        variant="card"
        title="Essence Mascara Lash Princess"
        thumbnail={CDN_THUMB}
      />,
    );
    const img = view.container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img as HTMLImageElement);
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.textContent).toBe("EM");
  });

  it("reserves the fixed box for each variant", () => {
    const view = render(
      <ProductThumb
        variant="phone"
        title="X"
        thumbnail=""
      />,
    );
    expect((view.container.firstElementChild as HTMLElement).className).toContain("size-14");
    view.rerender(
      <ProductThumb
        variant="card"
        title="X"
        thumbnail=""
      />,
    );
    const box = view.container.firstElementChild as HTMLElement;
    expect(box.className).toContain("h-30");
    expect(box.className).toContain("w-full");
  });
});
