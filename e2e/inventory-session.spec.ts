import { expect, test } from "@playwright/test";

import { expectAxeClean } from "./support/axe";
import { gotoApp, installMockApi, setRandom } from "./support/mock-api";
import { createSessionProduct, SESSION_PRODUCT_VALUES } from "./support/product-wizard";

import type { Page } from "@playwright/test";

const SESSION_TITLE = SESSION_PRODUCT_VALUES.title;

async function seedSession(page: Page) {
  const api = await installMockApi(page, { mutationDelayMs: 500 });
  await gotoApp(page, "/products/new");
  await createSessionProduct(page, SESSION_PRODUCT_VALUES);
  return api;
}

async function advanceToReview(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Base price")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Weight (kg)")).toBeVisible();
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("button", { name: "Save changes" })).toBeVisible();
}

async function openEdit(page: Page, title: string) {
  const trigger = page.getByRole("button", { name: `Edit ${title}` }).first();
  await trigger.focus();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Edit product" });
  await expect(dialog).toBeVisible();
  return { trigger, dialog };
}

async function openDelete(page: Page, title: string) {
  const trigger = page.getByRole("button", { name: `Delete ${title}` }).first();
  await trigger.focus();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Delete product?" });
  await expect(dialog).toBeVisible();
  return { trigger, dialog };
}

function requestsOf(api: Awaited<ReturnType<typeof seedSession>>, method: string) {
  return api.records.filter((record) => record.method === method);
}

test.describe("session product edit and delete flows", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("edits a created session row locally with prefill, validation, no PATCH and reopen state", async ({
    page,
  }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    await expect(table.getByText("HOM-LUM-SES-001")).toBeVisible();
    const dialog = page.getByRole("dialog", { name: "Edit product" });
    const getsBefore = requestsOf(api, "GET").length;
    await openEdit(page, SESSION_TITLE);

    await expect(dialog.getByText("HOM-LUM-SES-001 - Home Decoration - step 1 of 4")).toBeVisible();
    await expect(page.getByLabel("Product title")).toHaveValue(SESSION_TITLE);
    await expect(page.getByLabel("Brand")).toHaveValue("Lume");
    await expect(page.getByLabel("Category")).toContainText("Home Decoration");
    await expect(page.getByLabel("Description")).toHaveValue(SESSION_PRODUCT_VALUES.description);
    await page.getByLabel("Product title").fill("Session Glow Lamp Pro");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("HOM-LUM-SES-001 - Home Decoration - step 2 of 4")).toBeVisible();
    await expect(page.getByLabel("Base price")).toHaveValue("29.99");
    await expect(page.getByLabel("Discount (%)")).toHaveValue("10");
    await expect(page.getByLabel("Color 1")).toHaveValue("Red");
    await expect(page.getByLabel("SKU code 1")).toHaveValue("SKU-RED-1001");
    await expect(page.getByLabel("Extra price 1")).toHaveValue("2");

    await page.getByLabel("SKU code 1").fill("SKU-GR-1003");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Use SKU-XXX-0000")).toBeVisible();
    await page.getByLabel("SKU code 1").fill("SKU-RED-1001");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("HOM-LUM-SES-001 - Home Decoration - step 3 of 4")).toBeVisible();
    await expect(page.getByLabel("Weight (kg)")).toHaveValue("1.2");
    await expect(page.getByLabel("Requires special fragile handling")).toBeChecked();
    await expect(page.getByLabel("Hazardous material disclaimer")).toBeChecked();
    await expect(page.getByLabel("Special shipping notes")).toHaveValue(
      "Packed in foam and double-boxed.",
    );
    await page.getByRole("button", { name: "Review" }).click();
    await expect(dialog.getByText("Red / M")).toBeVisible();
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(dialog).toBeHidden();
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product updated" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText("Session Glow Lamp Pro - $29.99");
    await expect(table.getByText("Session Glow Lamp Pro")).toBeVisible();
    await expect(table.getByText(SESSION_TITLE, { exact: true })).toHaveCount(0);
    expect(requestsOf(api, "PATCH")).toHaveLength(0);
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);

    await openEdit(page, "Session Glow Lamp Pro");
    await expect(page.getByLabel("Product title")).toHaveValue("Session Glow Lamp Pro");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("rolls back a failed local edit and completes Retry without PATCH or GET", async ({
    page,
  }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    const getsBefore = requestsOf(api, "GET").length;
    const dialog = page.getByRole("dialog", { name: "Edit product" });
    await openEdit(page, SESSION_TITLE);
    await page.getByLabel("Product title").fill("Session Glow Lamp Fail");
    await advanceToReview(page);

    await setRandom(page, 0.01);
    await page.getByRole("button", { name: "Save changes" }).click();
    const errorToast = page
      .locator('[role="alert"]')
      .filter({ hasText: "Couldn't update product" });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText("Rolled back to the previous values.");
    await expect(dialog).toBeHidden();
    await expect(table.getByText(SESSION_TITLE, { exact: true })).toBeVisible();
    await expect(table.getByText("Session Glow Lamp Fail", { exact: true })).toHaveCount(0);
    expect(requestsOf(api, "PATCH")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);

    await setRandom(page, 0.99);
    const retry = errorToast.getByRole("button", { name: "Retry" });
    await retry.evaluate((button) => {
      const element = button as HTMLButtonElement;
      element.click();
      element.click();
    });
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product updated" });
    await expect(successToast).toBeVisible();
    await expect(table.getByText("Session Glow Lamp Fail", { exact: true })).toBeVisible();
    await expect(table.getByText(SESSION_TITLE, { exact: true })).toHaveCount(0);
    expect(requestsOf(api, "PATCH")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);
  });

  test("removes a category-edited session row from the mismatched overlay without PATCH or GET", async ({
    page,
  }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();

    await page.getByRole("button", { name: "All categories" }).click();
    await page.getByRole("option", { name: "Home Decoration" }).click();
    await expect(page).toHaveURL(/category=home-decoration&page=1/);
    await expect
      .poll(
        () =>
          api.records.find(
            (record) =>
              record.method === "GET" && record.pathname === "/products/category/home-decoration",
          )?.search,
      )
      .toBe("?limit=0");
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();
    const getsBeforeEdit = requestsOf(api, "GET").length;

    const dialog = page.getByRole("dialog", { name: "Edit product" });
    await openEdit(page, SESSION_TITLE);
    await page.getByLabel("Category").click();
    await page.getByRole("option", { name: "Smartphones" }).click();
    await advanceToReview(page);
    await setRandom(page, 0.99);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(dialog).toBeHidden();
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product updated" });
    await expect(successToast).toBeVisible();
    await expect(table.getByText(SESSION_TITLE)).toHaveCount(0);
    expect(requestsOf(api, "PATCH")).toHaveLength(0);
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBeforeEdit);
  });

  test("closes session delete with Cancel or Escape without DELETE", async ({ page }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    const { trigger, dialog } = await openDelete(page, SESSION_TITLE);

    await expect(dialog).toContainText(
      `${SESSION_TITLE} will be removed from the directory. Past transactions keep their lines.`,
    );
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "POST")).toHaveLength(1);
  });

  test("rolls back a failed session delete, retries locally and reveals the retained twelfth server row", async ({
    page,
  }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    await expect(page.getByText("1–12 of 195")).toBeVisible();
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();
    await expect(table.getByText("Everyday Notebook 12")).toHaveCount(0);
    const getsBefore = requestsOf(api, "GET").length;

    const { dialog } = await openDelete(page, SESSION_TITLE);
    await setRandom(page, 0.01);
    await dialog.getByRole("button", { name: "Delete" }).click();
    const errorToast = page
      .locator('[role="alert"]')
      .filter({ hasText: "Couldn't delete product" });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText("Rolled back to the previous list.");
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();
    await expect(page.getByText("1–12 of 195")).toBeVisible();
    await expect(table.getByText("Everyday Notebook 12")).toHaveCount(0);
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);

    await setRandom(page, 0.99);
    const retry = errorToast.getByRole("button", { name: "Retry" });
    await retry.evaluate((button) => {
      const element = button as HTMLButtonElement;
      element.click();
      element.click();
    });
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product deleted" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText(`${SESSION_TITLE} removed from the directory.`);
    await expect(table.getByText(SESSION_TITLE)).toHaveCount(0);
    await expect(table.getByText("Everyday Notebook 12")).toBeVisible();
    await expect(page.getByText("1–12 of 194")).toBeVisible();
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);
  });

  test("deletes from a filtered overlay with no network, empties results and shows no session row after reload", async ({
    page,
  }) => {
    const api = await seedSession(page);
    const table = page.getByRole("table");
    const search = page.getByRole("searchbox", { name: "Search products" });
    await search.fill("session");
    await expect(page).toHaveURL(/search=session&page=1/);
    await expect
      .poll(
        () =>
          api.records.find(
            (record) => record.method === "GET" && record.pathname === "/products/search",
          )?.search,
      )
      .toBe("?q=session&limit=0");
    await expect(page.getByText("1–1 of 1")).toBeVisible();
    await expect(table.getByText(SESSION_TITLE)).toBeVisible();
    const getsBefore = requestsOf(api, "GET").length;

    const { dialog } = await openDelete(page, SESSION_TITLE);
    await setRandom(page, 0.99);
    await dialog.getByRole("button", { name: "Delete" }).click();
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product deleted" });
    await expect(successToast).toBeVisible();
    await expect(table.getByText(SESSION_TITLE)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No products match" })).toBeVisible();
    await expect(page.getByText("0–0 of 0")).toBeVisible();
    expect(requestsOf(api, "DELETE")).toHaveLength(0);
    expect(requestsOf(api, "GET")).toHaveLength(getsBefore);

    await gotoApp(page, "/products?page=1");
    await expect(page.getByText("1–12 of 194")).toBeVisible();
    await expect(page.getByRole("table").getByText(SESSION_TITLE)).toHaveCount(0);
    await expect(page.getByRole("table").getByText("Everyday Notebook 12")).toBeVisible();
  });

  test("passes axe for the session overlay and edit/delete dialogs", async ({ page }) => {
    await seedSession(page);
    await expectAxeClean(page);

    const dialog = page.getByRole("dialog", { name: "Edit product" });
    const { trigger: editTrigger } = await openEdit(page, SESSION_TITLE);
    await expectAxeClean(page, { include: "dialog[open]" });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(editTrigger).toBeFocused();

    const deleteDialog = page.getByRole("dialog", { name: "Delete product?" });
    const { trigger: deleteTrigger } = await openDelete(page, SESSION_TITLE);
    await expectAxeClean(page, { include: "dialog[open]" });
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(deleteTrigger).toBeFocused();
  });
});
