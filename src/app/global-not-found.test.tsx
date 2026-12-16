import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import GlobalNotFound from "./global-not-found";

describe("global not-found page", () => {
  it("renders its own html and body document shell", () => {
    const markup = renderToStaticMarkup(<GlobalNotFound />);

    expect(markup.startsWith("<html")).toBe(true);
    expect(markup).toContain("<body");
    expect(markup).toContain("Page not found");
  });

  it("shows the heading, body and a link back to /products", () => {
    render(<GlobalNotFound />);

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to products" })).toHaveAttribute(
      "href",
      "/products",
    );
  });
});
