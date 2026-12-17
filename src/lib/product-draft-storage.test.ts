import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PRODUCT_DRAFT_STORAGE_KEY } from "@/constants/inventory";
import type { ProductDraft } from "@/store/product-draft-slice";

import {
  clearProductDraft,
  productDraftStorageSchema,
  readProductDraft,
  writeProductDraft,
} from "./product-draft-storage";
import { EMPTY_PRODUCT_FORM_VALUES } from "./product-wizard-defaults";

const DRAFT: ProductDraft = {
  schemaVersion: 1,
  values: {
    ...EMPTY_PRODUCT_FORM_VALUES,
    title: "Spec Probe Widget",
    variations: [{ color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: "2" }],
  },
  currentStep: 2,
  savedAt: "2026-12-17T10:00:00.000Z",
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("productDraftStorageSchema", () => {
  it("accepts a blank draft because incomplete drafts are valid", () => {
    expect(() =>
      productDraftStorageSchema.validateSync(
        { ...DRAFT, values: EMPTY_PRODUCT_FORM_VALUES, currentStep: 1 },
        { strict: true },
      ),
    ).not.toThrow();
  });
});

describe("product-draft-storage", () => {
  it("writes and reads one draft JSON payload under the draft key", () => {
    writeProductDraft(DRAFT);

    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBe(JSON.stringify(DRAFT));
    expect(readProductDraft()).toEqual(DRAFT);
  });

  it("returns null when no key is stored and clears the key on clearProductDraft", () => {
    expect(readProductDraft()).toBeNull();

    writeProductDraft(DRAFT);
    clearProductDraft();

    expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it("removes the key and returns null for corrupt JSON, wrong versions, or structural failures", () => {
    const corruptPayloads = [
      "not json",
      JSON.stringify({ ...DRAFT, schemaVersion: 2 }),
      JSON.stringify({ ...DRAFT, schemaVersion: undefined }),
      JSON.stringify({ ...DRAFT, currentStep: 5 }),
      JSON.stringify({ ...DRAFT, currentStep: "2" }),
      JSON.stringify({ ...DRAFT, savedAt: undefined }),
      JSON.stringify({ ...DRAFT, values: { ...DRAFT.values, title: 42 } }),
      JSON.stringify({ ...DRAFT, values: { ...DRAFT.values, requiresSpecialHandling: "false" } }),
      JSON.stringify({ ...DRAFT, values: { ...DRAFT.values, variations: [{ color: "Red" }] } }),
      JSON.stringify({ ...DRAFT, values: { ...DRAFT.values, variations: "none" } }),
      JSON.stringify({ schemaVersion: 1, values: DRAFT.values, currentStep: 2 }),
    ];

    for (const payload of corruptPayloads) {
      window.localStorage.setItem(PRODUCT_DRAFT_STORAGE_KEY, payload);

      expect(readProductDraft(), payload).toBeNull();
      expect(window.localStorage.getItem(PRODUCT_DRAFT_STORAGE_KEY), payload).toBeNull();
    }
  });

  it("catches storage read, write and remove exceptions without logging", () => {
    const consoleSpies = [
      vi.spyOn(console, "log").mockImplementation(() => undefined),
      vi.spyOn(console, "warn").mockImplementation(() => undefined),
      vi.spyOn(console, "error").mockImplementation(() => undefined),
    ];

    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage denied");
    });
    expect(readProductDraft()).toBeNull();
    getItem.mockRestore();

    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => writeProductDraft(DRAFT)).not.toThrow();
    setItem.mockRestore();

    const removeItem = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage denied");
    });
    window.localStorage.setItem(PRODUCT_DRAFT_STORAGE_KEY, "{broken");
    expect(readProductDraft()).toBeNull();
    expect(() => clearProductDraft()).not.toThrow();
    removeItem.mockRestore();

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it("returns null and no-ops on the server where window is undefined", () => {
    writeProductDraft(DRAFT);
    vi.stubGlobal("window", undefined);

    expect(readProductDraft()).toBeNull();
    expect(() => writeProductDraft(DRAFT)).not.toThrow();
    expect(() => clearProductDraft()).not.toThrow();
  });
});
