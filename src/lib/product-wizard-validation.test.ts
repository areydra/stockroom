import { describe, expect, it, vi } from "vitest";

import { basicInfoSchema, type ProductWizardFormValues } from "@/lib/product-wizard-schema";

import {
  PRODUCT_WIZARD_STEP_FIELDS,
  collectStepValidationIssues,
  collectWizardValidationIssues,
  firstInvalidPath,
} from "./product-wizard-validation";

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

const ROWS = [
  { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "0" },
  { color: "Blue", size: "L", sku: "SKU-BLU-1002", extraPrice: "0" },
];

describe("product-wizard-validation", () => {
  it("returns no issues for a valid form on every data step and the full wizard", () => {
    expect(collectStepValidationIssues(1, VALID)).toEqual([]);
    expect(collectStepValidationIssues(2, VALID)).toEqual([]);
    expect(collectStepValidationIssues(3, VALID)).toEqual([]);
    expect(collectWizardValidationIssues(VALID)).toEqual([]);
  });

  it("collects step 1 issues in schema order with exact messages", () => {
    const issues = collectStepValidationIssues(1, {
      ...VALID,
      title: "",
      brand: "   ",
      category: "",
      description: "short",
    });

    expect(issues).toEqual([
      { path: "title", message: "Title is required" },
      { path: "brand", message: "Brand is required" },
      { path: "category", message: "Select a category" },
      { path: "description", message: "Description must be at least 20 characters" },
    ]);
  });

  it("normalizes array paths and keeps one issue per path with the first message", () => {
    const issues = collectStepValidationIssues(2, {
      ...VALID,
      price: "0",
      stock: "-1",
      discount: "100",
      variations: [
        { color: "", size: "", sku: "", extraPrice: "" },
        { color: "", size: "", sku: "SKU-red-1001", extraPrice: "" },
      ],
    });

    expect(issues).toEqual([
      { path: "price", message: "Price must be greater than 0" },
      { path: "stock", message: "Stock quantity must be a whole number, 0 or more" },
      { path: "discount", message: "Discount must be between 0 and 99" },
      { path: "variations.0.sku", message: "Use SKU-XXX-0000" },
      { path: "variations.1.sku", message: "Use SKU-XXX-0000" },
    ]);
  });

  it("collects issues across every step with the composed wizard schema", () => {
    const issues = collectWizardValidationIssues({
      ...VALID,
      title: "ab",
      price: "0",
      weight: "0",
      requiresSpecialHandling: true,
      hazardousMaterialDisclaimer: false,
      specialShippingNotes: "too short",
    });

    expect(issues.map((issue) => issue.path).sort()).toEqual(
      ["title", "price", "weight", "hazardousMaterialDisclaimer", "specialShippingNotes"].sort(),
    );
    expect(issues.find((issue) => issue.path === "specialShippingNotes")?.message).toBe(
      "Shipping notes must be at least 10 characters",
    );
  });

  it("orders invalid fields by step definition and returns null when nothing matches", () => {
    expect(
      firstInvalidPath(
        1,
        [
          { path: "description", message: "x" },
          { path: "brand", message: "x" },
        ],
        [],
      ),
    ).toBe("brand");
    expect(firstInvalidPath(1, [], [])).toBeNull();
    expect(firstInvalidPath(1, [{ path: "price", message: "x" }], [])).toBeNull();

    expect(
      firstInvalidPath(
        3,
        [
          { path: "specialShippingNotes", message: "x" },
          { path: "weight", message: "x" },
        ],
        [],
      ),
    ).toBe("weight");
    expect(firstInvalidPath(3, [], [])).toBeNull();
    expect(
      firstInvalidPath(
        4,
        [
          { path: "title", message: "x" },
          { path: "weight", message: "x" },
        ],
        ROWS,
      ),
    ).toBeNull();
  });

  it("prioritizes step 2 fields before variation rows and walks rows in key order", () => {
    expect(
      firstInvalidPath(
        2,
        [
          { path: "variations.1.sku", message: "x" },
          { path: "stock", message: "x" },
        ],
        ROWS,
      ),
    ).toBe("stock");

    expect(firstInvalidPath(2, [{ path: "variations.1.size", message: "x" }], ROWS)).toBe(
      "variations.1.size",
    );
    expect(
      firstInvalidPath(
        2,
        [
          { path: "variations.0.sku", message: "x" },
          { path: "variations.0.color", message: "x" },
        ],
        ROWS,
      ),
    ).toBe("variations.0.color");
    expect(
      firstInvalidPath(
        2,
        [
          { path: "variations.1.extraPrice", message: "x" },
          { path: "variations.0.size", message: "x" },
        ],
        ROWS,
      ),
    ).toBe("variations.0.size");
    expect(firstInvalidPath(2, [{ path: "variations", message: "Duplicate SKU code" }], ROWS)).toBe(
      "variations",
    );
    expect(firstInvalidPath(2, [{ path: "variations.2.sku", message: "x" }], ROWS)).toBeNull();
    expect(firstInvalidPath(2, [{ path: "variations.0.sku", message: "x" }], [])).toBeNull();
  });

  it("rethrows a non-ValidationError thrown by the schema", () => {
    const spy = vi.spyOn(basicInfoSchema, "validateSync").mockImplementation(() => {
      throw new Error("schema crashed");
    });

    expect(() => collectStepValidationIssues(1, VALID)).toThrow("schema crashed");

    spy.mockRestore();
  });

  it("publishes the step field order used for focus", () => {
    expect(PRODUCT_WIZARD_STEP_FIELDS[1]).toEqual(["title", "brand", "category", "description"]);
    expect(PRODUCT_WIZARD_STEP_FIELDS[2]).toEqual(["price", "stock", "discount", "variations"]);
    expect(PRODUCT_WIZARD_STEP_FIELDS[3]).toEqual([
      "weight",
      "width",
      "height",
      "depth",
      "requiresSpecialHandling",
      "hazardousMaterialDisclaimer",
      "specialShippingNotes",
    ]);
    expect(PRODUCT_WIZARD_STEP_FIELDS[4]).toEqual([]);
  });
});
