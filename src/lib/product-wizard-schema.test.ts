import { describe, expect, it } from "vitest";

import {
  basicInfoSchema,
  pricingStockSchema,
  productWizardSchema,
  shippingSchema,
  type ProductWizardFormValues,
} from "./product-wizard-schema";

import type { ValidationError } from "yup";

const VALID: ProductWizardFormValues = {
  title: "Essence Mascara Lash Princess",
  brand: "Essence",
  category: "beauty",
  description: "A long enough product description for validation.",
  price: "9.99",
  stock: "99",
  discount: "10",
  variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" }],
  weight: "1",
  width: "10",
  height: "20",
  depth: "30",
  requiresSpecialHandling: false,
  hazardousMaterialDisclaimer: false,
  specialShippingNotes: "",
};

async function errorMessages(
  schema: typeof productWizardSchema,
  values: ProductWizardFormValues,
): Promise<Record<string, string>> {
  try {
    await schema.validate(values, { abortEarly: false });
    return {};
  } catch (error) {
    const validationError = error as ValidationError;
    const messages: Record<string, string> = {};
    for (const inner of validationError.inner) {
      if (inner.path && !(inner.path in messages)) messages[inner.path] = inner.message;
    }
    return messages;
  }
}

function allMessagesForPath(error: ValidationError, path: string): string[] {
  return error.inner.filter((inner) => inner.path === path).map((inner) => inner.message);
}

async function duplicateErrors(values: ProductWizardFormValues): Promise<ValidationError | null> {
  try {
    await productWizardSchema.validate(values, { abortEarly: false });
    return null;
  } catch (error) {
    return error as ValidationError;
  }
}

describe("product-wizard-schema", () => {
  it("accepts a valid form with fragile off and empty variations", async () => {
    await expect(
      productWizardSchema.validate({ ...VALID, variations: [], discount: "" }),
    ).resolves.toBeTruthy();
  });

  it("validates step 1 fields and messages", async () => {
    const messages = await errorMessages(basicInfoSchema as typeof productWizardSchema, {
      ...VALID,
      title: "Al",
      brand: "",
      category: "",
      description: "short",
    });

    expect(messages.title).toBe("Title must be at least 3 characters");
    expect(messages.brand).toBe("Brand is required");
    expect(messages.category).toBe("Select a category");
    expect(messages.description).toBe("Description must be at least 20 characters");
    expect(
      await errorMessages(basicInfoSchema as typeof productWizardSchema, {
        ...VALID,
        title: "",
      }),
    ).toMatchObject({ title: "Title is required" });
  });

  it("validates step 2 price, stock, discount and SKU rules", async () => {
    const products = await errorMessages(pricingStockSchema as typeof productWizardSchema, {
      ...VALID,
      price: "0",
      stock: "1.5",
      discount: "100",
      variations: [
        { color: "", size: "", sku: "SKU-RED-1", extraPrice: "-1" },
        { color: "Blue", size: "L", sku: "SKU-GR-1003", extraPrice: "0" },
      ],
    });

    expect(products.price).toBe("Price must be greater than 0");
    expect(products.stock).toBe("Stock quantity must be a whole number, 0 or more");
    expect(products.discount).toBe("Discount must be between 0 and 99");
    expect(products["variations[0].sku"]).toBe("Use SKU-XXX-0000");
    expect(products["variations[1].sku"]).toBe("Use SKU-XXX-0000");
    expect(products["variations[0].color"]).toBeUndefined();
    expect(products["variations[0].size"]).toBeUndefined();
    expect(products["variations[0].extraPrice"]).toBeUndefined();
  });

  it("accepts values outside the removed extra constraints per Feature 2", async () => {
    const values: ProductWizardFormValues = {
      ...VALID,
      brand: "B".repeat(61),
      description: "D".repeat(2001),
      price: "12.345",
      discount: "12.345",
      variations: [
        {
          color: "C".repeat(31),
          size: "S".repeat(21),
          sku: "SKU-RED-1001",
          extraPrice: "-1",
        },
      ],
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "N".repeat(1001),
    };

    const valid = await productWizardSchema.validate(values);
    expect(valid).toBeTruthy();

    const minimal = await productWizardSchema.validate({
      ...VALID,
      variations: [{ color: "", size: "", sku: "SKU-RED-1002", extraPrice: "" }],
    });
    expect(minimal.variations?.[0]?.sku).toBe("SKU-RED-1002");
  });

  it("accepts three-letter SKU codes and rejects two-letter, malformed and lowercase codes", async () => {
    const valid = await productWizardSchema.validate({
      ...VALID,
      variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" }],
    });
    expect(valid.variations?.[0]?.sku).toBe("SKU-RED-1001");

    for (const sku of [
      "SKU-GR-1003",
      "SKU-RE-1001",
      "sku-red-1001",
      "SKU-RED-100",
      "SKU-RED-10012",
    ]) {
      const messages = await errorMessages(productWizardSchema, {
        ...VALID,
        variations: [{ color: "Red", size: "M", sku, extraPrice: "0" }],
      });
      expect(messages["variations[0].sku"], sku).toBe("Use SKU-XXX-0000");
    }
  });

  it("rejects a duplicate SKU case-insensitively on the later row", async () => {
    const sameCase = await duplicateErrors({
      ...VALID,
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
        { color: "Blue", size: "L", sku: "SKU-RED-1001", extraPrice: "0" },
      ],
    });
    expect(sameCase).not.toBeNull();
    if (!sameCase) throw new Error("Expected validation error");
    expect(allMessagesForPath(sameCase, "variations.1.sku")).toContain("Duplicate SKU code");
    expect(allMessagesForPath(sameCase, "variations.0.sku")).not.toContain("Duplicate SKU code");

    const mixedCase = await duplicateErrors({
      ...VALID,
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
        { color: "Blue", size: "L", sku: "sku-red-1001", extraPrice: "0" },
      ],
    });
    expect(mixedCase).not.toBeNull();
    if (!mixedCase) throw new Error("Expected validation error");
    expect(allMessagesForPath(mixedCase, "variations.1.sku")).toContain("Duplicate SKU code");
  });

  it("validates step 3 shipping fields and fragile-conditional rules", async () => {
    const messages = await errorMessages(shippingSchema as typeof productWizardSchema, {
      ...VALID,
      weight: "0",
    });
    expect(messages.weight).toBe("Weight must be greater than 0");

    const fragile = await errorMessages(productWizardSchema, {
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "Fragile.",
    });
    expect(fragile.hazardousMaterialDisclaimer).toBe(
      "Hazardous material disclaimer must be checked",
    );
    expect(fragile.specialShippingNotes).toBe("Shipping notes must be at least 10 characters");

    const validFragile = await productWizardSchema.validate({
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Handle with care.",
    });
    expect(validFragile.requiresSpecialHandling).toBe(true);
  });
});
