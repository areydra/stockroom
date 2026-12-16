import type { RawProduct } from "@/types/product.types";

import { CATEGORY_FIXTURES } from "./categories";

export const PRODUCT_TOTAL = 194;

const SPECIAL_PRODUCTS: RawProduct[] = [
  {
    id: 1,
    title: "Essence Mascara Lash Princess",
    description: "A volumising mascara that lifts lashes for a dramatic look all day.",
    category: "beauty",
    price: 9.99,
    discountPercentage: 7.17,
    rating: 4.94,
    stock: 5,
    brand: "Essence",
    sku: "SKU-BE-0001",
    weight: 2,
    dimensions: { width: 15.14, height: 13.08, depth: 22.99 },
    availabilityStatus: "Low Stock",
    thumbnail:
      "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp",
    reviews: [
      {
        reviewerName: "Alice Reviewer",
        reviewerEmail: "alice.reviewer@example.com",
        rating: 4,
        comment: "Lovely mascara",
      },
    ],
    tags: ["beauty", "mascara"],
    warrantyInformation: "1 year warranty",
    shippingInformation: "Ships in 24 hours",
    returnPolicy: "30-day return policy",
    minimumOrderQuantity: 2,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "1234567890123",
    },
    images: [
      "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp",
    ],
  },
  {
    id: 2,
    title: "Apple iPhone 15 Pro",
    description: "A titanium smartphone with a powerful camera system and all-day battery.",
    category: "smartphones",
    price: 1199,
    discountPercentage: 0,
    rating: 4.8,
    stock: 99,
    brand: "Apple",
    sku: "SKU-SM-0002",
    weight: 1,
    dimensions: { width: 7.1, height: 14.7, depth: 0.8 },
    availabilityStatus: "In Stock",
    thumbnail: "https://cdn.dummyjson.com/product-images/smartphones/iphone-15-pro/thumbnail.webp",
    tags: ["smartphones"],
    warrantyInformation: "1 year warranty",
    shippingInformation: "Ships in 24 hours",
    returnPolicy: "30-day return policy",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "2234567890123",
    },
    images: ["https://cdn.dummyjson.com/product-images/smartphones/iphone-15-pro/1.webp"],
  },
  {
    id: 3,
    title: "Apple",
    description: "A crisp and sweet orchard apple, great as a quick everyday snack.",
    category: "groceries",
    price: 1.99,
    discountPercentage: 0,
    rating: 4.2,
    stock: 0,
    brand: "Farm Fresh",
    sku: "SKU-GR-0003",
    weight: 0,
    dimensions: { width: 8, height: 8, depth: 8 },
    availabilityStatus: "Out of Stock",
    thumbnail: "",
    tags: ["groceries", "fruit"],
    warrantyInformation: "No warranty",
    shippingInformation: "Ships in 24 hours",
    returnPolicy: "7-day return policy",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "3234567890123",
    },
    images: [],
  },
  {
    id: 4,
    title: "Phone Tripod Stand",
    description: "An adjustable aluminum tripod stand for phones, tablets and small cameras.",
    category: "mobile-accessories",
    price: 19.99,
    discountPercentage: 5,
    rating: 4.3,
    stock: 12,
    brand: "GripKit",
    sku: "SKU-MA-0004",
    weight: 0.6,
    dimensions: { width: 12, height: 30, depth: 12 },
    availabilityStatus: "Low Stock",
    thumbnail: "https://images.example.com/tripod-stand.jpg",
    tags: ["mobile-accessories"],
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "4234567890123",
    },
    images: [],
  },
  {
    id: 5,
    title: "Samsung Galaxy Phone Case",
    description: "A rugged protective phone case with raised edges and a clear back.",
    category: "mobile-accessories",
    price: 14.5,
    discountPercentage: 10,
    rating: 4.1,
    stock: 40,
    brand: "ShieldCo",
    sku: "SKU-MA-0005",
    weight: 0.2,
    dimensions: { width: 8, height: 16, depth: 1.2 },
    availabilityStatus: "In Stock",
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mobile-accessories/galaxy-case/thumbnail.webp",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "5234567890123",
    },
    images: ["https://cdn.dummyjson.com/product-images/mobile-accessories/galaxy-case/1.webp"],
  },
  {
    id: 6,
    title: "Wireless Phone Charger",
    description: "A fast wireless charging pad compatible with modern phones and earbuds.",
    category: "mobile-accessories",
    price: 29.99,
    discountPercentage: 12,
    rating: 3.9,
    stock: 13,
    brand: "ChargeUp",
    sku: "SKU-MA-0006",
    weight: 0.3,
    dimensions: { width: 10, height: 10, depth: 1.5 },
    availabilityStatus: "In Stock",
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mobile-accessories/wireless-charger/thumbnail.webp",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "6234567890123",
    },
    images: ["https://cdn.dummyjson.com/product-images/mobile-accessories/wireless-charger/1.webp"],
  },
  {
    id: 7,
    title: "Gaming Laptop Pro",
    description: "A high refresh rate laptop with a dedicated graphics card for gaming.",
    category: "laptops",
    price: 1499,
    discountPercentage: 8,
    rating: 4.6,
    stock: 30,
    brand: "NovaTech",
    sku: "SKU-LA-0007",
    weight: 2.4,
    dimensions: { width: 36, height: 2, depth: 25 },
    availabilityStatus: "In Stock",
    thumbnail: "https://cdn.dummyjson.com/product-images/laptops/gaming-laptop-pro/thumbnail.webp",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: "7234567890123",
    },
    images: ["https://cdn.dummyjson.com/product-images/laptops/gaming-laptop-pro/1.webp"],
  },
];

const ADJECTIVES = [
  "Classic",
  "Modern",
  "Compact",
  "Premium",
  "Everyday",
  "Studio",
  "Urban",
  "Lightweight",
];

const NOUNS = ["Mug", "Jacket", "Lamp", "Watch", "Notebook", "Backpack", "Bottle", "Chair"];

function padId(id: number): string {
  return String(id).padStart(4, "0");
}

function categoryFor(id: number): string {
  const category = CATEGORY_FIXTURES[(id - 1) % CATEGORY_FIXTURES.length];
  return category ? category.slug : "beauty";
}

function skuFor(id: number, category: string): string {
  const letters = category
    .split("-")
    .map((part) => part.charAt(0).toUpperCase())
    .join("")
    .slice(0, 4)
    .padEnd(2, "X");
  return `SKU-${letters}-${padId(id)}`;
}

function buildGeneratedProduct(id: number): RawProduct {
  const category = categoryFor(id);
  const stock = id % 37 === 0 ? 0 : ((id * 7) % 60) + 1;
  const availabilityStatus =
    id === 13 ? undefined : stock === 0 ? "Out of Stock" : stock <= 12 ? "Low Stock" : "In Stock";
  const price = Math.round(((id * 13) % 950) + 350) / 10;
  const rating = Math.round((((id * 17) % 50) + 0) / 10) / 1;
  const thumbnail =
    id % 11 === 0
      ? ""
      : id % 23 === 0
        ? "https://images.example.com/off-host-product.jpg"
        : `https://cdn.dummyjson.com/product-images/${category}/product-${id}/thumbnail.webp`;
  const adjective = ADJECTIVES[id % ADJECTIVES.length] ?? "Classic";
  const noun = NOUNS[id % NOUNS.length] ?? "Mug";

  return {
    id,
    title: `${adjective} ${noun} ${id}`,
    description: `A dependable ${noun.toLowerCase()} made for everyday use in the ${category} range, number ${id}.`,
    category,
    price,
    discountPercentage: id % 5 === 0 ? 0 : (id % 15) + 1,
    rating: Math.min(5, rating),
    stock,
    brand: `Stockroom ${id % 12}`,
    sku: skuFor(id, category),
    weight: Math.round(((id % 20) + 1) * 0.25 * 4) / 4,
    dimensions: { width: 10 + (id % 12), height: 5 + (id % 9), depth: 4 + (id % 7) },
    ...(availabilityStatus === undefined ? {} : { availabilityStatus }),
    thumbnail,
    reviews: [
      {
        reviewerName: `Reviewer ${id}`,
        reviewerEmail: `reviewer${id}@example.com`,
        rating: 4,
        comment: `A solid ${noun.toLowerCase()} overall.`,
      },
    ],
    tags: [category],
    warrantyInformation: "1 year warranty",
    shippingInformation: "Ships in 24 hours",
    returnPolicy: "30-day return policy",
    minimumOrderQuantity: 1,
    meta: {
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      barcode: `${1000000000000 + id}`,
    },
    images: thumbnail === "" ? [] : [thumbnail],
    ...(id === 13 ? { availabilityStatus: "unknown" } : {}),
  };
}

function buildProducts(): RawProduct[] {
  const generated: RawProduct[] = [];
  for (let id = 8; id <= PRODUCT_TOTAL; id += 1) {
    generated.push(buildGeneratedProduct(id));
  }
  return [...SPECIAL_PRODUCTS, ...generated];
}

export const PRODUCT_FIXTURES: RawProduct[] = buildProducts();

export const PRODUCT_BY_ID: ReadonlyMap<number, RawProduct> = new Map(
  PRODUCT_FIXTURES.map((product) => [product.id, product]),
);
