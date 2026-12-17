export const VARIATION_KEYS = ["color", "size", "sku", "extraPrice"] as const;

export type VariationKey = (typeof VARIATION_KEYS)[number];

export const VARIATION_FIELDS = [
  { key: "color", label: "Color", inputMode: "text" },
  { key: "size", label: "Size", inputMode: "text" },
  { key: "sku", label: "SKU code", inputMode: "text" },
  { key: "extraPrice", label: "Extra price", inputMode: "decimal" },
] as const satisfies readonly { key: VariationKey; label: string; inputMode: "text" | "decimal" }[];

export const VARIATION_FIELD_WRAPPER_CLASSES = "min-w-0 [&_label]:lg:sr-only";
