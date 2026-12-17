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

  it("accepts three-letter SKU codes and rejects two-letter, malformed, empty and lowercase codes", async () => {
    for (const sku of ["SKU-RED-1001", "SKU-ABC-0000", "SKU-ZZZ-9999", "  SKU-RED-1001  "]) {
      const valid = await productWizardSchema.validate({
        ...VALID,
        variations: [{ color: "Red", size: "M", sku, extraPrice: "0" }],
      });
      expect(valid.variations?.[0]?.sku, sku).toBe(sku.trim());
    }

    for (const sku of [
      "SKU-GR-1003",
      "SKU-RE-1001",
      "SKU-RE-10010",
      "sku-red-1001",
      "SKU-red-1001",
      "SKU-RED-100",
      "SKU-RED-10012",
      "SKU-123-1001",
      "SKU_RED_1001",
      "",
      "   ",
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

  it("rejects duplicate SKU rows in cases, whitespace and later rows while skipping empty SKUs", async () => {
    const thirdRow = await duplicateErrors({
      ...VALID,
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
        { color: "Blue", size: "L", sku: "SKU-BLU-1002", extraPrice: "0" },
        { color: "Green", size: "S", sku: "SKU-RED-1001", extraPrice: "0" },
      ],
    });
    expect(thirdRow).not.toBeNull();
    if (!thirdRow) throw new Error("Expected validation error");
    expect(allMessagesForPath(thirdRow, "variations.2.sku")).toContain("Duplicate SKU code");
    expect(allMessagesForPath(thirdRow, "variations.1.sku")).not.toContain("Duplicate SKU code");

    const spaced = await duplicateErrors({
      ...VALID,
      variations: [
        { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
        { color: "Blue", size: "L", sku: "  SKU-RED-1001  ", extraPrice: "0" },
      ],
    });
    expect(spaced).not.toBeNull();
    if (!spaced) throw new Error("Expected validation error");
    expect(allMessagesForPath(spaced, "variations.1.sku")).toContain("Duplicate SKU code");

    const emptyRows = await duplicateErrors({
      ...VALID,
      variations: [
        { color: "", size: "", sku: "", extraPrice: "" },
        { color: "", size: "L", sku: "   ", extraPrice: "" },
      ],
    });
    expect(emptyRows).not.toBeNull();
    if (!emptyRows) throw new Error("Expected validation error");
    expect(allMessagesForPath(emptyRows, "variations[0].sku")).toContain("Use SKU-XXX-0000");
    expect(allMessagesForPath(emptyRows, "variations[0].sku")).not.toContain("Duplicate SKU code");
    expect(allMessagesForPath(emptyRows, "variations.1.sku")).not.toContain("Duplicate SKU code");
    expect(allMessagesForPath(emptyRows, "variations[1].sku")).not.toContain("Duplicate SKU code");
  });

  it("enforces price, stock and discount numeric bounds", async () => {
    for (const price of ["0", "-1", "abc", " ", "", "Infinity"]) {
      const messages = await errorMessages(pricingStockSchema as typeof productWizardSchema, {
        ...VALID,
        price,
      });
      expect(messages.price, price).toBe("Price must be greater than 0");
    }
    for (const price of ["0.01", "9.99", "12.345"]) {
      await expect(pricingStockSchema.validate({ ...VALID, price })).resolves.toBeTruthy();
    }

    for (const stock of ["-1", "1.5", "0.5", "abc", "", " ", "Infinity"]) {
      const messages = await errorMessages(pricingStockSchema as typeof productWizardSchema, {
        ...VALID,
        stock,
      });
      expect(messages.stock, stock).toBe("Stock quantity must be a whole number, 0 or more");
    }
    for (const stock of ["0", "1", "99"]) {
      await expect(pricingStockSchema.validate({ ...VALID, stock })).resolves.toBeTruthy();
    }

    for (const discount of ["100", "-1", "12.5x", "abc"]) {
      const messages = await errorMessages(pricingStockSchema as typeof productWizardSchema, {
        ...VALID,
        discount,
      });
      expect(messages.discount, discount).toBe("Discount must be between 0 and 99");
    }
    for (const discount of ["0", "99", "", " "]) {
      await expect(pricingStockSchema.validate({ ...VALID, discount })).resolves.toBeTruthy();
    }
  });

  it("enforces shipping dimensions and the fragile-handling conditional", async () => {
    for (const [field, label] of [
      ["weight", "Weight"],
      ["width", "Width"],
      ["height", "Height"],
      ["depth", "Depth"],
    ] as const) {
      for (const value of ["0", "-2", "abc", "", " "]) {
        const messages = await errorMessages(shippingSchema as typeof productWizardSchema, {
          ...VALID,
          [field]: value,
        });
        expect(messages[field], `${field}=${JSON.stringify(value)}`).toBe(
          `${label} must be greater than 0`,
        );
      }
      await expect(shippingSchema.validate({ ...VALID, [field]: "2.5" })).resolves.toBeTruthy();
    }

    await expect(
      productWizardSchema.validate({
        ...VALID,
        requiresSpecialHandling: false,
        hazardousMaterialDisclaimer: true,
        specialShippingNotes: "x",
      }),
    ).resolves.toBeTruthy();

    const fragileMissing = await errorMessages(productWizardSchema, {
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "123456789",
    });
    expect(fragileMissing.hazardousMaterialDisclaimer).toBe(
      "Hazardous material disclaimer must be checked",
    );
    expect(fragileMissing.specialShippingNotes).toBe(
      "Shipping notes must be at least 10 characters",
    );

    const disclaimerOnly = await errorMessages(productWizardSchema, {
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "1234567890",
    });
    expect(disclaimerOnly).toEqual({
      hazardousMaterialDisclaimer: "Hazardous material disclaimer must be checked",
    });

    const whitespaceNotes = await errorMessages(productWizardSchema, {
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "          ",
    });
    expect(whitespaceNotes).toEqual({ specialShippingNotes: "Shipping notes are required" });

    const fragileTen = await productWizardSchema.validate({
      ...VALID,
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: true,
      specialShippingNotes: "1234567890",
    });
    expect(fragileTen.specialShippingNotes).toBe("1234567890");
  });

  it("enforces step 1 boundaries and composes step rules across the full schema", async () => {
    const step1 = basicInfoSchema as typeof productWizardSchema;

    expect(await errorMessages(step1, { ...VALID, title: "ab" })).toMatchObject({
      title: "Title must be at least 3 characters",
    });
    expect(await errorMessages(step1, { ...VALID, title: "   " })).toMatchObject({
      title: "Title is required",
    });
    expect(await errorMessages(step1, { ...VALID, title: "T".repeat(101) })).toMatchObject({
      title: "Title must be at most 100 characters",
    });
    expect(await errorMessages(step1, { ...VALID, brand: "   " })).toMatchObject({
      brand: "Brand is required",
    });
    expect(await errorMessages(step1, { ...VALID, category: " " })).toMatchObject({
      category: "Select a category",
    });
    expect(await errorMessages(step1, { ...VALID, description: "D".repeat(19) })).toMatchObject({
      description: "Description must be at least 20 characters",
    });
    expect(await errorMessages(step1, { ...VALID, description: "" })).toMatchObject({
      description: "Description is required",
    });

    await expect(basicInfoSchema.validate({ ...VALID, title: "abc" })).resolves.toBeTruthy();
    await expect(
      basicInfoSchema.validate({ ...VALID, title: "T".repeat(100) }),
    ).resolves.toBeTruthy();
    await expect(
      basicInfoSchema.validate({ ...VALID, description: "D".repeat(20) }),
    ).resolves.toBeTruthy();

    const composed = await errorMessages(productWizardSchema, {
      ...VALID,
      title: "",
      price: "0",
      weight: "0",
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "too short",
    });
    expect(composed).toMatchObject({
      title: "Title is required",
      price: "Price must be greater than 0",
      weight: "Weight must be greater than 0",
      hazardousMaterialDisclaimer: "Hazardous material disclaimer must be checked",
      specialShippingNotes: "Shipping notes must be at least 10 characters",
    });
  });
});
