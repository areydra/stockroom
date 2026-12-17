import * as yup from "yup";

import { SKU_PATTERN } from "@/constants/inventory";

export type ProductWizardStep = 1 | 2 | 3 | 4;

export type VariationFormRow = {
  color: string;
  size: string;
  sku: string;
  extraPrice: string;
};

export type ProductWizardFormValues = {
  title: string;
  brand: string;
  category: string;
  description: string;
  price: string;
  stock: string;
  discount: string;
  variations: VariationFormRow[];
  weight: string;
  width: string;
  height: string;
  depth: string;
  requiresSpecialHandling: boolean;
  hazardousMaterialDisclaimer: boolean;
  specialShippingNotes: string;
};

function decimalPlaces(value: string): number {
  const parts = value.split(".");
  return parts[1]?.length ?? 0;
}

const titleField = yup
  .string()
  .trim()
  .required("Title is required")
  .min(3, "Title must be at least 3 characters")
  .max(100, "Title must be at most 100 characters");

const brandField = yup
  .string()
  .trim()
  .required("Brand is required")
  .max(60, "Brand must be at most 60 characters");

const categoryField = yup.string().trim().required("Select a category");

const descriptionField = yup
  .string()
  .trim()
  .required("Description is required")
  .min(20, "Description must be at least 20 characters")
  .max(2000, "Description must be at most 2000 characters");

const priceField = yup
  .string()
  .trim()
  .required("Price must be greater than 0")
  .test("price-positive", "Price must be greater than 0", (value) => {
    if (!value) return true;
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0;
  })
  .test("price-decimals", "Price can have at most 2 decimal places", (value) =>
    value ? decimalPlaces(value) <= 2 : true,
  );

const stockField = yup
  .string()
  .trim()
  .required("Stock quantity must be a whole number, 0 or more")
  .test("stock-whole", "Stock quantity must be a whole number, 0 or more", (value) => {
    if (!value) return true;
    const numeric = Number(value);
    return Number.isInteger(numeric) && numeric >= 0;
  });

const discountField = yup
  .string()
  .trim()
  .test("discount-range", "Discount must be between 0 and 99", (value) => {
    if (!value) return true;
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 && numeric <= 99 && decimalPlaces(value) <= 2;
  });

const variationSchema = yup.object({
  color: yup
    .string()
    .trim()
    .required("Color is required")
    .max(30, "Color must be at most 30 characters"),
  size: yup
    .string()
    .trim()
    .required("Size is required")
    .max(20, "Size must be at most 20 characters"),
  sku: yup.string().trim().required("Use SKU-XXX-0000").matches(SKU_PATTERN, "Use SKU-XXX-0000"),
  extraPrice: yup
    .string()
    .trim()
    .test("extra-price", "Extra price must be 0 or more", (value) => {
      if (!value) return true;
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric >= 0 && decimalPlaces(value) <= 2;
    }),
});

const variationsField = yup
  .array()
  .of(variationSchema)
  .test("unique-sku", "Duplicate SKU code", function checkUniqueSkus(rows) {
    if (!rows) return true;
    const seen = new Set<string>();
    for (let index = 0; index < rows.length; index += 1) {
      const sku = (rows[index]?.sku ?? "").trim().toLowerCase();
      if (sku.length === 0) continue;
      if (seen.has(sku)) {
        return this.createError({
          path: `${this.path}.${index}.sku`,
          message: "Duplicate SKU code",
        });
      }
      seen.add(sku);
    }
    return true;
  });

const positiveNumberField = (label: string) =>
  yup
    .string()
    .trim()
    .required(`${label} must be greater than 0`)
    .test(`${label}-positive`, `${label} must be greater than 0`, (value) => {
      if (!value) return true;
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric > 0;
    });

export const basicInfoSchema = yup.object({
  title: titleField,
  brand: brandField,
  category: categoryField,
  description: descriptionField,
});

export const pricingStockSchema = yup.object({
  price: priceField,
  stock: stockField,
  discount: discountField,
  variations: variationsField,
});

export const shippingSchema = yup.object({
  weight: positiveNumberField("Weight"),
  width: positiveNumberField("Width"),
  height: positiveNumberField("Height"),
  depth: positiveNumberField("Depth"),
  requiresSpecialHandling: yup.boolean().default(false),
  hazardousMaterialDisclaimer: yup.boolean().when("requiresSpecialHandling", {
    is: true,
    then: (schema) => schema.oneOf([true], "Hazardous material disclaimer must be checked"),
    otherwise: (schema) => schema.notRequired(),
  }),
  specialShippingNotes: yup.string().when("requiresSpecialHandling", {
    is: true,
    then: (schema) =>
      schema
        .trim()
        .required("Shipping notes are required")
        .min(10, "Shipping notes must be at least 10 characters")
        .max(1000, "Shipping notes must be at most 1000 characters"),
    otherwise: (schema) => schema.notRequired(),
  }),
});

export const productWizardSchema = basicInfoSchema
  .concat(pricingStockSchema)
  .concat(shippingSchema);
