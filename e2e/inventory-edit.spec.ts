import { expect, test } from "@playwright/test";

import { expectAxeClean } from "./support/axe";
import { gotoApp, installMockApi, setRandom } from "./support/mock-api";

import type { Page } from "@playwright/test";

const ORIGINAL_TITLE = "Essence Mascara Lash Princess";

async function advanceToReviewAndSave(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Base price")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Weight (kg)")).toBeVisible();
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("button", { name: "Save changes" })).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
}

test.describe("inventory edit flow", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("opens from a row and card, validates, saves optimistically and passes axe", async ({
    page,
  }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products?page=1");
    await setRandom(page, 0.99);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();

    const rowEdit = page.getByRole("button", { name: `Edit ${ORIGINAL_TITLE}` }).first();
    await rowEdit.click();
    const firstDialog = page.getByRole("dialog", { name: "Edit product" });
    await expect(firstDialog).toBeVisible();
    await expect(page.getByLabel("Product title")).toHaveValue(ORIGINAL_TITLE);
    await expectAxeClean(page, { include: "dialog[open]" });
    await page.keyboard.press("Escape");
    await expect(firstDialog).toBeHidden();
    await expect(rowEdit).toBeFocused();

    await page.getByRole("button", { name: "Cards view" }).click();
    await page.getByRole("button", { name: `Edit ${ORIGINAL_TITLE}` }).click();
    const dialog = page.getByRole("dialog", { name: "Edit product" });
    await expect(dialog).toBeVisible();

    const title = page.getByLabel("Product title");
    await title.fill("Al");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Title must be at least 3 characters")).toBeVisible();
    await expect(title).toBeFocused();

    await title.fill("Essence Mascara Updated");
    const getsBefore = api.records.filter((record) => record.method === "GET").length;
    await advanceToReviewAndSave(page);

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Essence Mascara Updated")).toBeVisible();
    await expect(page.getByText("Saving…")).toBeVisible();
    await expect
      .poll(() => api.records.filter((record) => record.method === "PATCH").length)
      .toBe(1);

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product updated" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText("Essence Mascara Updated - $9.99");
    await expect(page.getByText("Saving…")).toHaveCount(0);
    expect(api.records.filter((record) => record.method === "PATCH")).toHaveLength(1);
    expect(api.records.filter((record) => record.method === "GET")).toHaveLength(getsBefore);
    expect(api.records.find((record) => record.method === "PATCH")?.body).toMatchObject({
      title: "Essence Mascara Updated",
      category: "beauty",
      requiresSpecialHandling: false,
    });
  });

  test("rolls back a forced simulated failure and completes Retry once", async ({ page }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products?page=1");
    await setRandom(page, 0.01);
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();

    await page
      .getByRole("button", { name: `Edit ${ORIGINAL_TITLE}` })
      .first()
      .click();
    await expect(page.getByRole("dialog", { name: "Edit product" })).toBeVisible();
    await page.getByLabel("Product title").fill("Essence Retry Title");
    await advanceToReviewAndSave(page);

    const errorToast = page
      .locator('[role="alert"]')
      .filter({ hasText: "Couldn't update product" });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText("Rolled back to the previous values.");
    await expect(page.getByRole("table").getByText(ORIGINAL_TITLE)).toBeVisible();
    await expect(page.getByText("Essence Retry Title")).toHaveCount(0);
    expect(api.records.filter((record) => record.method === "PATCH")).toHaveLength(0);

    await setRandom(page, 0.99);
    const retry = errorToast.getByRole("button", { name: "Retry" });
    await retry.click();
    await expect(retry).toBeDisabled();
    await expect
      .poll(() => api.records.filter((record) => record.method === "PATCH").length)
      .toBe(1);

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product updated" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText("Essence Retry Title - $9.99");
    await expect(page.getByRole("table").getByText("Essence Retry Title")).toBeVisible();
    expect(api.records.filter((record) => record.method === "PATCH")).toHaveLength(1);
  });
});
