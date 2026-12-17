import { expect } from "@playwright/test";

import { setRandom } from "./mock-api";

import type { Page } from "@playwright/test";

export type WizardTestValues = {
  title: string;
  brand: string;
  categoryName: string;
  description: string;
  price: string;
  stock: string;
  discount?: string;
  variation?: {
    color: string;
    size: string;
    sku: string;
    extraPrice?: string;
  };
  requiresSpecialHandling?: boolean;
  specialShippingNotes?: string;
};

export const WIZARD_VALUES: WizardTestValues = {
  title: "Browser Session Lamp",
  brand: "SmokeCo",
  categoryName: "Laptops",
  description: "A compact desk lamp with a warm amber shade and braided cord for daily use.",
  price: "24.50",
  stock: "7",
  discount: "5",
  variation: { color: "Black", size: "M", sku: "SKU-BLK-1001", extraPrice: "2.50" },
  requiresSpecialHandling: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

export const SESSION_PRODUCT_VALUES: WizardTestValues = {
  title: "Session Glow Lamp",
  brand: "Lume",
  categoryName: "Home Decoration",
  description: "A warm brass desk lamp with a glowing shade for evening reading.",
  price: "29.99",
  stock: "8",
  discount: "10",
  variation: { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" },
  requiresSpecialHandling: true,
  specialShippingNotes: "Packed in foam and double-boxed.",
};

export async function fillWizardToReview(
  page: Page,
  values: WizardTestValues = WIZARD_VALUES,
): Promise<void> {
  await page.getByLabel("Product title").fill(values.title);
  await page.getByLabel("Brand").fill(values.brand);
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: values.categoryName }).click();
  await page.getByLabel("Description").fill(values.description);

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Base price")).toBeVisible();
  await page.getByLabel("Base price").fill(values.price);
  await page.getByLabel("Stock quantity").fill(values.stock);
  if (values.discount !== undefined) await page.getByLabel("Discount (%)").fill(values.discount);
  if (values.variation) {
    await page.getByRole("button", { name: "Add variation" }).click();
    await page.getByLabel("Color 1").fill(values.variation.color);
    await page.getByLabel("Size 1").fill(values.variation.size);
    await page.getByLabel("SKU code 1").fill(values.variation.sku);
    if (values.variation.extraPrice !== undefined) {
      await page.getByLabel("Extra price 1").fill(values.variation.extraPrice);
    }
  }

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Weight (kg)")).toBeVisible();
  await page.getByLabel("Weight (kg)").fill("1.2");
  await page.getByLabel("Width (cm)").fill("20");
  await page.getByLabel("Height (cm)").fill("30");
  await page.getByLabel("Depth (cm)").fill("12");
  if (values.requiresSpecialHandling) {
    await page.getByLabel("Requires special fragile handling").check();
    await page.getByLabel("Hazardous material disclaimer").check();
    await page
      .getByLabel("Special shipping notes")
      .fill(values.specialShippingNotes ?? "Packed in foam and double-boxed.");
  }

  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("heading", { name: "1 - Basic information" })).toBeVisible();
}

export async function saveWizardToDirectory(
  page: Page,
  values: WizardTestValues = WIZARD_VALUES,
): Promise<void> {
  await fillWizardToReview(page, values);
  const save = page.getByRole("button", { name: "Save product" });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page).toHaveURL(/\/products\?page=1$/);
}

export async function createSessionProduct(
  page: Page,
  values: WizardTestValues = SESSION_PRODUCT_VALUES,
): Promise<void> {
  await setRandom(page, 0.99);
  await saveWizardToDirectory(page, values);
  const successToast = page.locator('[role="status"]').filter({ hasText: "Product created" });
  await expect(successToast).toBeVisible();
  await expect(page.getByText(values.title).first()).toBeVisible();
  await expect(page.getByText("Saving…")).toHaveCount(0);
}
