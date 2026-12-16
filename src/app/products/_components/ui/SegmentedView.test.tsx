import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SegmentedView } from "./SegmentedView";

const options = [
  { value: "table", label: "Table", ariaLabel: "Table view", icon: "table" },
  { value: "cards", label: "Cards", ariaLabel: "Cards view", icon: "grid" },
] as const;

describe("SegmentedView", () => {
  it("exposes pressed state for the active segment", () => {
    render(
      <SegmentedView
        ariaLabel="View"
        options={options}
        value="table"
        onChange={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Cards view" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("reports the chosen segment", async () => {
    const onChange = vi.fn();
    render(
      <SegmentedView
        ariaLabel="View"
        options={options}
        value="table"
        onChange={onChange}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Cards view" }));

    expect(onChange).toHaveBeenCalledWith("cards");
  });
});
