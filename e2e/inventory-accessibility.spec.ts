import { expect, test } from "@playwright/test";

import { expectAxeClean } from "./support/axe";
import { gotoApp, installMockApi } from "./support/mock-api";
import { fillWizardToReview, SESSION_PRODUCT_VALUES } from "./support/product-wizard";

const DRAFT_KEY = "stockroom.product-draft.v1";

test.describe("product wizard accessibility", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("covers blank, Review and Resume states with axe, keyboard and focus checks", async ({
    page,
  }) => {
    await installMockApi(page);
    await gotoApp(page, "/products/new");
    await expect(page.getByLabel("Product title")).toBeVisible();
    await expectAxeClean(page);

    await fillWizardToReview(page, SESSION_PRODUCT_VALUES);
    await expect(page.getByRole("heading", { name: "1 - Basic information" })).toBeVisible();
    await expectAxeClean(page);

    await page.getByRole("button", { name: "Edit basic information" }).click();
    await expect(page.getByLabel("Product title")).toHaveValue(SESSION_PRODUCT_VALUES.title);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Base price")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Weight (kg)")).toBeVisible();
    await page.getByRole("button", { name: "Review" }).click();
    await expect(page.getByRole("button", { name: "Save product" })).toBeVisible();
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .toContain(SESSION_PRODUCT_VALUES.title);

    await page.reload({ waitUntil: "networkidle" });
    const dialog = page.getByRole("dialog", { name: "Resume saved product draft?" });
    await expect(dialog).toBeVisible();
    const resume = dialog.getByRole("button", { name: "Resume" });
    const discard = dialog.getByRole("button", { name: "Discard" });
    await expect(resume).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Shift+Tab");
    await expect(discard).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(resume).toBeFocused();
    await expectAxeClean(page, { include: "dialog[open]" });

    await resume.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Edit basic information" })).toBeFocused();
    await expectAxeClean(page);
  });
});
