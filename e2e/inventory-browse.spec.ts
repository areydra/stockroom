import { expect, test } from "@playwright/test";

import { expectAxeClean } from "./support/axe";
import { gotoApp, installMockApi } from "./support/mock-api";

const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

for (const viewport of VIEWPORTS) {
  test.describe(`inventory browse — ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("redirects, searches, filters, sorts, paginates, toggles view and passes axe", async ({
      page,
    }) => {
      const api = await installMockApi(page);
      await gotoApp(page, "/");
      await expect(page).toHaveURL(/\/products\?page=1$/);

      const results =
        viewport.width < 768
          ? page.getByRole("list", { name: "Products" })
          : page.getByRole("table");
      await expect(results.getByText("Essence Mascara Lash Princess")).toBeVisible();
      await expect(page.getByText("1–12 of 194")).toBeVisible();
      await expectAxeClean(page);

      const search = page.getByRole("searchbox", { name: "Search products" });
      await search.fill("phone");
      await expect(page).toHaveURL(/search=phone&page=1/);
      await expect(results.getByText("Phone Tripod Stand")).toBeVisible();
      await expect
        .poll(() =>
          api.records.some(
            (record) =>
              record.method === "GET" &&
              record.pathname === "/products/search" &&
              record.search === "?q=phone&limit=12&skip=0",
          ),
        )
        .toBe(true);

      await page.getByRole("button", { name: "Clear search" }).click();
      await expect(page).toHaveURL(/\/products\?page=1$/);

      await page.getByRole("button", { name: "Next page" }).click();
      await expect(page).toHaveURL(/\/products\?page=2$/);
      await expect(page.getByText("13–24 of 194")).toBeVisible();
      await expect
        .poll(() =>
          api.records.some(
            (record) =>
              record.method === "GET" &&
              record.pathname === "/products" &&
              record.search === "?limit=12&skip=12",
          ),
        )
        .toBe(true);
      await page.getByRole("button", { name: "Previous page" }).click();
      await expect(page).toHaveURL(/\/products\?page=1$/);

      if (viewport.width < 768) {
        await page.getByRole("button", { name: "Filters" }).click();
        const drawer = page.getByRole("dialog", { name: "Filters" });
        await expect(drawer).toBeVisible();
        await expectAxeClean(page, { include: "dialog[open]" });
        await drawer.getByRole("option", { name: "Beauty" }).click();
        await drawer.getByRole("option", { name: "Price: low → high" }).click();
        await drawer.getByRole("button", { name: "Apply" }).click();
        await expect(drawer).not.toBeVisible();
      } else {
        await page.getByRole("button", { name: "All categories" }).click();
        await expect(page.getByRole("option", { name: "Beauty" })).toBeVisible();
        await expectAxeClean(page);
        await page.getByRole("option", { name: "Beauty" }).click();
        await page.getByRole("button", { name: "Default" }).click();
        await page.getByRole("option", { name: "Price: low → high" }).click();
      }

      await expect(page).toHaveURL(/category=beauty&sort=price_asc&page=1$/);
      await expect
        .poll(() =>
          api.records.some(
            (record) =>
              record.method === "GET" &&
              record.pathname === "/products/category/beauty" &&
              record.search === "?limit=0",
          ),
        )
        .toBe(true);

      await page.getByRole("button", { name: "Cards view" }).click();
      await expect(page.getByRole("button", { name: "Cards view" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(page).toHaveURL(/category=beauty&sort=price_asc&page=1$/);
    });
  });
}
