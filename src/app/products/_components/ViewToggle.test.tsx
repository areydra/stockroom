import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { makeStore } from "@/store";
import { setViewMode } from "@/store/ui-slice";

import { ViewToggle } from "./ViewToggle";

function renderToggle(store = makeStore()) {
  render(
    <Provider store={store}>
      <ViewToggle />
    </Provider>,
  );
  return store;
}

describe("ViewToggle", () => {
  it("starts with the table view pressed and cards unpressed", () => {
    const store = renderToggle();

    expect(store.getState().ui.viewMode).toBe("table");
    expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Cards view" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("updates only the ui slice when cards is pressed", () => {
    const store = renderToggle();

    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));

    expect(store.getState().ui.viewMode).toBe("cards");
    expect(screen.getByRole("button", { name: "Cards view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(store.getState().filters).toEqual({ search: "", category: null, sort: null, page: 1 });
  });

  it("reflects an external Redux view mode change", () => {
    const store = makeStore();
    renderToggle(store);

    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));
    expect(screen.getByRole("button", { name: "Cards view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    act(() => {
      store.dispatch(setViewMode("table"));
    });
    expect(screen.getByRole("button", { name: "Table view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
