import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./Button";

describe("Button", () => {
  it("defaults to type button so it never submits a form by accident", () => {
    render(<Button>Save changes</Button>);

    expect(screen.getByRole("button", { name: "Save changes" })).toHaveAttribute("type", "button");
  });

  it("keeps an explicit type when one is given", () => {
    render(<Button type="submit">Submit</Button>);

    expect(screen.getByRole("button", { name: "Submit" })).toHaveAttribute("type", "submit");
  });

  it("can be disabled while a request is pending", () => {
    render(<Button disabled>Retry</Button>);

    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
  });
});
