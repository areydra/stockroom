import { describe, expect, it } from "vitest";

import {
  basicInfoSchema,
  editProductSchema,
  pricingStockSchema,
  shippingSchema,
  type EditProductFormValues,
} from "./edit-product-schema";

import type { ValidationError } from "yup";

const VALID: EditProductFormValues = {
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

async function errorMessages(schema: typeof editProductSchema, values: EditProductFormValues) {
  try {
    await schema.validate(values, { abortEarly: false });
    return {} as Record<string, string>;
  } catch (error) {
    const validationError = error as ValidationError;
    const messages: Record<string, string> = {};
    for (const inner of validationError.inner) {
      if (inner.path && !(inner.path in messages)) messages[inner.path] = inner.message;
    }
    return messages;
  }
}

describe("edit-product-schema", () => {
  it("accepts a valid form with fragile off and empty variations", async () => {
    await expect(
      editProductSchema.validate({ ...VALID, variations: [], discount: "" }),
    ).resolves.toBeTruthy();
  });

  it("validates step 1 fields and messages", async () => {
    const messages = await errorMessages(basicInfoSchema as typeof editProductSchema, {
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
      await errorMessages(basicInfoSchema as typeof editProductSchema, { ...VALID, title: "" }),
    ).toMatchObject({ title: "Title is required" });
  });

  it("validates step 2 price, stock, discount, variation and duplicate SKU rules", async () => {
    const products = await errorMessages(pricingStockSchema as typeof editProductSchema, {
      ...VALID,
      price: "0",
      stock: "1.5",
      discount: "100",
      variations: [
        { color: "", size: "", sku: "SKU-RED-1", extraPrice: "-1" },
        { color: "Blue", size: "L", sku: "sku-red-1001", extraPrice: "0" },
      ],
    });

    expect(products.price).toBe("Price must be greater than 0");
    expect(products.stock).toBe("Stock quantity must be a whole number, 0 or more");
    expect(products.discount).toBe("Discount must be between 0 and 99");
    expect(products["variations[0].color"]).toBe("Color is required");
    expect(products["variations[0].size"]).toBe("Size is required");
    expect(products["variations[0].sku"]).toBe("Use SKU-XXX-0000");
    expect(products["variations[0].extraPrice"]).toBe("Extra price must be 0 or more");

    const duplicates = await errorMessages(editProductSchema, {
      ...VALID,
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
        { color: "Blue", size: "L", sku: "sku-red-1001", extraPrice: "0" },
      ],
    });
    expect(Object.values(duplicates)).toContain("Duplicate SKU code");

    const decimals = await errorMessages(editProductSchema, { ...VALID, price: "12.345" });
    expect(decimals.price).toBe("Price can have at most 2 decimal places");
  });

  it("validates step 3 shipping fields and fragile-conditional rules", async () => {
    const messages = await errorMessages(shippingSchema as typeof editProductSchema, {
      ...VALID,
      weight: "0",
    });
    expect(messages.weight).toBe("Weight must be greater than 0");

    const fragile = await errorMessages(editProductSchema, {
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "Fragile.",
    });
    expect(fragile.hazardousMaterialDisclaimer).toBe(
      "Hazardous material disclaimer must be checked",
    );
    expect(fragile.specialShippingNotes).toBe("Shipping notes must be at least 10 characters");

    const validFragile = await editProductSchema.validate({
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "Handle with care.",
    });
    expect(validFragile.requiresSpecialHandling).toBe(true);
  });
});
