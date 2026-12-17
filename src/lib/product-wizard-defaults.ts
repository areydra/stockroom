import type { ProductWizardFormValues } from "@/lib/product-wizard-schema";
import type { Product, UpdateProductRequest } from "@/types/product.types";

export const EMPTY_PRODUCT_FORM_VALUES: ProductWizardFormValues = {
  title: "",
  brand: "",
  category: "",
  description: "",
  price: "",
  stock: "",
  discount: "",
  variations: [],
  weight: "",
  width: "",
  height: "",
  depth: "",
  requiresSpecialHandling: false,
  hazardousMaterialDisclaimer: false,
  specialShippingNotes: "",
};

export function cloneProductFormValues(values: ProductWizardFormValues): ProductWizardFormValues {
  return {
    ...values,
    variations: values.variations.map((variation) => ({ ...variation })),
  };
}

function inputNumber(value: string): number {
  const trimmed = value.trim();
  return trimmed.length === 0 ? 0 : Number(trimmed);
}

export function productToFormDefaults(product: Product): ProductWizardFormValues {
  return {
    title: product.title,
    brand: product.brand,
    category: product.category,
    description: product.description,
    price: String(product.price),
    stock: String(product.stock),
    discount: String(product.discountPercentage),
    variations: product.variations.map((variation) => ({
      color: variation.color,
      size: variation.size,
      sku: variation.sku,
      extraPrice: String(variation.extraPrice),
    })),
    weight: String(product.weight),
    width: String(product.dimensions.width),
    height: String(product.dimensions.height),
    depth: String(product.dimensions.depth),
    requiresSpecialHandling: product.requiresSpecialHandling,
    hazardousMaterialDisclaimer: product.hazardousMaterialDisclaimer ?? false,
    specialShippingNotes: product.specialShippingNotes ?? "",
  };
}

export function toProductRequest(values: ProductWizardFormValues): UpdateProductRequest {
  const request: UpdateProductRequest = {
    title: values.title.trim(),
    brand: values.brand.trim(),
    category: values.category,
    description: values.description.trim(),
    price: Number(values.price),
    stock: Number(values.stock),
    discountPercentage: inputNumber(values.discount),
    variations: values.variations.map((variation) => ({
      color: variation.color.trim(),
      size: variation.size.trim(),
      sku: variation.sku.trim(),
      extraPrice: inputNumber(variation.extraPrice),
    })),
    weight: Number(values.weight),
    dimensions: {
      width: Number(values.width),
      height: Number(values.height),
      depth: Number(values.depth),
    },
    requiresSpecialHandling: values.requiresSpecialHandling,
  };

  if (values.requiresSpecialHandling) {
    request.hazardousMaterialDisclaimer = true;
    request.specialShippingNotes = values.specialShippingNotes.trim();
  }

  return request;
}
