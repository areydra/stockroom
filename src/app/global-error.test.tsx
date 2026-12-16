import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import GlobalError from "./global-error";

describe("global error boundary", () => {
  it("renders its own html and body document shell", () => {
    const markup = renderToStaticMarkup(
      <GlobalError
        error={new Error("root failed")}
        reset={() => undefined}
      />,
    );

    expect(markup.startsWith("<html")).toBe(true);
    expect(markup).toContain("<body");
    expect(markup).toContain("Something went wrong");
  });

  it("announces the error, focuses the heading and resets from Try again", () => {
    const reset = vi.fn();
    render(
      <GlobalError
        error={new Error("root failed")}
        reset={reset}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1, name: "Something went wrong" });
    expect(heading).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
