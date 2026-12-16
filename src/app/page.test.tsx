import { redirect } from "next/navigation";

import { describe, expect, it, vi } from "vitest";

import HomePage from "./page";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

describe("root route", () => {
  it("redirects to /products?page=1", () => {
    HomePage();

    expect(redirect).toHaveBeenCalledWith("/products?page=1");
  });
});
