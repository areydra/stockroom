import { expect, test } from "@playwright/test";

import { PRODUCT_FIXTURES } from "../src/testing/fixtures/products";

import { expectAxeClean } from "./support/axe";
import { gotoApp, installMockApi, setRandom } from "./support/mock-api";

const ORIGINAL_TITLE = "Essence Mascara Lash Princess";

test.describe("inventory delete flow", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("cancel and Escape close with focus return and dialog axe", async ({ page }) => {
    const api = await installMockApi(page);
    await gotoApp(page, "/products?page=1");
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();

    const deleteButton = page.getByRole("button", { name: `Delete ${ORIGINAL_TITLE}` }).first();
    await deleteButton.focus();
    await deleteButton.click();
    const dialog = page.getByRole("dialog", { name: "Delete product?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(
      `${ORIGINAL_TITLE} will be removed from the directory. Past transactions keep their lines.`,
    );
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    await expect(cancel).toBeFocused();
    await expectAxeClean(page, { include: "dialog[open]" });

    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(deleteButton).toBeFocused();

    await deleteButton.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(deleteButton).toBeFocused();
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(0);
  });

  test("confirms delayed optimistic removal, success toast and no refetch", async ({ page }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products?page=1");
    await setRandom(page, 0.99);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();
    const getsBefore = api.records.filter((record) => record.method === "GET").length;

    await page
      .getByRole("button", { name: `Delete ${ORIGINAL_TITLE}` })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name: "Delete product?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete" }).click();

    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toHaveCount(0);
    await expect
      .poll(() => api.records.filter((record) => record.method === "DELETE").length)
      .toBe(1);

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product deleted" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText(`${ORIGINAL_TITLE} removed from the directory.`);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toHaveCount(0);
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(1);
    expect(api.records.filter((record) => record.method === "GET")).toHaveLength(getsBefore);
  });

  test("rolls back a forced failure and completes Retry once", async ({ page }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products?page=1");
    await setRandom(page, 0.01);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();

    await page
      .getByRole("button", { name: `Delete ${ORIGINAL_TITLE}` })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name: "Delete product?" });
    await dialog.getByRole("button", { name: "Delete" }).click();

    const errorToast = page
      .locator('[role="alert"]')
      .filter({ hasText: "Couldn't delete product" });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText("Rolled back to the previous list.");
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(0);

    await setRandom(page, 0.99);
    const retry = errorToast.getByRole("button", { name: "Retry" });
    await retry.click();
    await expect(retry).toBeDisabled();
    await expect
      .poll(() => api.records.filter((record) => record.method === "DELETE").length)
      .toBe(1);

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product deleted" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText(`${ORIGINAL_TITLE} removed from the directory.`);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toHaveCount(0);
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(1);
  });

  test("clamps page 2 to page 1 after deleting its only row and restores focus", async ({
    page,
  }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600, page2SingleRow: true });
    await gotoApp(page, "/products?page=2");
    await setRandom(page, 0.99);
    const page2Product = PRODUCT_FIXTURES[12];
    if (!page2Product) throw new Error("Expected a page 2 fixture product");
    const page2Title = page2Product.title;

    await expect(page.getByRole("table").getByText(page2Title)).toBeVisible();
    await expect(page.getByText("13–13 of 13")).toBeVisible();

    await page
      .getByRole("button", { name: `Delete ${page2Title}` })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name: "Delete product?" });
    await dialog.getByRole("button", { name: "Delete" }).click();

    await expect(page).toHaveURL(/\/products\?page=1$/);
    await expect
      .poll(() =>
        api.records.some(
          (record) =>
            record.method === "GET" &&
            record.pathname === "/products" &&
            record.search === "?limit=12&skip=0",
        ),
      )
      .toBe(true);
    await expect(page.getByRole("heading", { level: 1, name: "Products" })).toBeFocused();

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product deleted" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText(`${page2Title} removed from the directory.`);
    await expect(page.getByRole("table").getByText(page2Title)).toHaveCount(0);
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(1);
  });
});
