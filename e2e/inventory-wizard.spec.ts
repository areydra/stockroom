import { expect, test } from "@playwright/test";

import { gotoApp, installMockApi, setRandom } from "./support/mock-api";
import { fillWizardToReview, WIZARD_VALUES } from "./support/product-wizard";

const DRAFT_KEY = "stockroom.product-draft.v1";

test.describe("inventory wizard flows", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("creates a product through the wizard and includes it in search, category and sort overlays", async ({
    page,
  }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products/new");
    await expect(page.getByLabel("Product title")).toBeVisible();

    const title = page.getByLabel("Product title");
    await title.fill("Al");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Title must be at least 3 characters")).toBeVisible();
    await expect(title).toBeFocused();

    await fillWizardToReview(page, WIZARD_VALUES);
    await page.getByRole("button", { name: "Edit basic information" }).click();
    await expect(page.getByLabel("Product title")).toHaveValue("Browser Session Lamp");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Base price")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Weight (kg)")).toBeVisible();
    await page.getByRole("button", { name: "Review" }).click();
    await expect(page.getByRole("button", { name: "Save product" })).toBeVisible();
    const getsBeforeSave = api.records.filter((record) => record.method === "GET").length;

    await setRandom(page, 0.99);
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page).toHaveURL(/\/products\?page=1$/);
    const table = page.getByRole("table");
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();
    await expect(table.getByText("Saving…")).toBeVisible();

    const successToast = page.locator('[role="status"]').filter({ hasText: "Product created" });
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText("Browser Session Lamp added to the directory.");
    await expect(table.getByText("Saving…")).toHaveCount(0);
    await expect(page.getByText("1–12 of 195")).toBeVisible();
    await expect(table.getByText("LAP-SMO-BRO-001")).toBeVisible();
    await expect
      .poll(() => api.records.filter((record) => record.method === "POST").length)
      .toBe(1);
    const post = api.records.find((record) => record.method === "POST");
    expect(post?.body).toMatchObject({
      title: "Browser Session Lamp",
      brand: "SmokeCo",
      category: "laptops",
      price: 24.5,
      stock: 7,
      discountPercentage: 5,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Packed in foam and double-boxed.",
    });
    expect(api.records.filter((record) => record.method === "PATCH")).toHaveLength(0);
    expect(api.records.filter((record) => record.method === "DELETE")).toHaveLength(0);
    expect(api.records.filter((record) => record.method === "GET")).toHaveLength(getsBeforeSave);

    const search = page.getByRole("searchbox", { name: "Search products" });
    await search.fill("Browser Session Lamp");
    await expect(page).toHaveURL(/search=Browser.*page=1/);
    await expect
      .poll(
        () =>
          api.records.find(
            (record) => record.method === "GET" && record.pathname === "/products/search",
          )?.search,
      )
      .toBe("?q=Browser+Session+Lamp&limit=0");
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();
    await expect(page.getByText("1–1 of 1")).toBeVisible();

    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page).toHaveURL(/\/products\?page=1$/);
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();

    await page.getByRole("button", { name: "All categories" }).click();
    await page.getByRole("option", { name: "Laptops" }).click();
    await expect(page).toHaveURL(/category=laptops&page=1/);
    await expect
      .poll(
        () =>
          api.records.find(
            (record) => record.method === "GET" && record.pathname === "/products/category/laptops",
          )?.search,
      )
      .toBe("?limit=0");
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();

    await page.getByRole("button", { name: "Laptops" }).click();
    await page.getByRole("option", { name: "All categories" }).click();
    await expect(page).toHaveURL(/\/products\?page=1$/);

    await page.getByRole("button", { name: "Default" }).click();
    await page.getByRole("option", { name: "Price: low → high" }).click();
    await expect(page).toHaveURL(/sort=price_asc&page=1/);
    await expect
      .poll(
        () =>
          api.records.find(
            (record) =>
              record.method === "GET" &&
              record.pathname === "/products" &&
              record.search.includes("sortBy=price"),
          )?.search,
      )
      .toBe("?limit=0&sortBy=price&order=asc");
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();
  });

  test("resumes and discards a saved draft across reloads and ignores a corrupt draft", async ({
    page,
  }) => {
    const api = await installMockApi(page);
    await gotoApp(page, "/products/new");
    await expect(page.getByLabel("Product title")).toBeVisible();

    await page.getByLabel("Product title").fill("Oak desk");
    await page.getByLabel("Brand").fill("Lume");
    await page.getByLabel("Category").click();
    await page.getByRole("option", { name: "Home Decoration" }).click();
    await page
      .getByLabel("Description")
      .fill("A warm brass desk lamp for evening reading and gifting.");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Base price")).toBeVisible();
    await page.getByLabel("Base price").fill("19.99");
    await page.getByLabel("Stock quantity").fill("5");
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .toContain("Oak desk");

    await page.reload({ waitUntil: "networkidle" });
    const resumeDialog = page.getByRole("dialog", { name: "Resume saved product draft?" });
    await expect(resumeDialog).toBeVisible();
    await expect(resumeDialog).toContainText("Oak desk");
    await expect(resumeDialog.getByRole("button", { name: "Resume" })).toBeFocused();
    await resumeDialog.getByRole("button", { name: "Resume" }).click();
    await expect(resumeDialog).toBeHidden();
    await expect(page.getByLabel("Base price")).toHaveValue("19.99");
    await expect(page.getByLabel("Base price")).toBeFocused();

    await page.reload({ waitUntil: "networkidle" });
    const discardDialog = page.getByRole("dialog", { name: "Resume saved product draft?" });
    await expect(discardDialog).toBeVisible();
    await discardDialog.getByRole("button", { name: "Discard" }).click();
    await expect(discardDialog).toBeHidden();
    await expect(page.getByLabel("Product title")).toHaveValue("");
    await expect(page.getByLabel("Product title")).toBeFocused();
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .toBeNull();

    await page.evaluate((key) => localStorage.setItem(key, "{broken"), DRAFT_KEY);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByLabel("Product title")).toHaveValue("");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .toBeNull();
    expect(api.records.filter((record) => record.method === "POST")).toHaveLength(0);
  });

  test("rolls back a simulated create failure, keeps the draft, then retries once", async ({
    page,
  }) => {
    const api = await installMockApi(page, { mutationDelayMs: 600 });
    await gotoApp(page, "/products/new");
    await expect(page.getByLabel("Product title")).toBeVisible();
    await fillWizardToReview(page, WIZARD_VALUES);
    const getsBeforeSave = api.records.filter((record) => record.method === "GET").length;
    await setRandom(page, 0.01);
    const save = page.getByRole("button", { name: "Save product" });
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page).toHaveURL(/\/products\?page=1$/);

    const errorToast = page
      .locator('[role="alert"]')
      .filter({ hasText: "Couldn't create product" });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText("Your draft is still saved in this tab. Try again.");
    const table = page.getByRole("table");
    await expect(table.getByText("Browser Session Lamp")).toHaveCount(0);
    await expect(page.getByText("1–12 of 194")).toBeVisible();
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .not.toBeNull();
    expect(api.records.filter((record) => record.method === "POST")).toHaveLength(0);

    await setRandom(page, 0.99);
    const retry = errorToast.getByRole("button", { name: "Retry" });
    await retry.evaluate((button) => {
      const element = button as HTMLButtonElement;
      element.click();
      element.click();
    });
    await expect(retry).toBeDisabled();
    const successToast = page.locator('[role="status"]').filter({ hasText: "Product created" });
    await expect(successToast).toBeVisible();
    await expect
      .poll(() => api.records.filter((record) => record.method === "POST").length)
      .toBe(1);
    await expect(table.getByText("Browser Session Lamp")).toBeVisible();
    await expect(page.getByText("1–12 of 195")).toBeVisible();
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
      .toBeNull();
    expect(api.records.filter((record) => record.method === "GET")).toHaveLength(getsBeforeSave);
  });
});
