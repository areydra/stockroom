export type SortValue = "price_asc" | "price_desc" | "title_asc" | "title_desc";

export type SortField = "price" | "title";

export type SortOrder = "asc" | "desc";

export type Variation = {
  color: string;
  size: string;
  sku: string;
  extraPrice: number;
};

export type Dimensions = {
  width: number;
  height: number;
  depth: number;
};

export type AvailabilityStatus = "In Stock" | "Low Stock" | "Out of Stock";

export type Product = {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand: string;
  sku: string;
  weight: number;
  dimensions: Dimensions;
  availabilityStatus: AvailabilityStatus | null;
  thumbnail: string;
  variations: Variation[];
  requiresSpecialHandling: boolean;
  hazardousMaterialDisclaimer?: boolean;
  specialShippingNotes?: string;
  isSessionLocal?: boolean;
};

export type Category = {
  slug: string;
  name: string;
  url: string;
};

export type RawProduct = {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  sku: string;
  weight: number;
  dimensions: Dimensions;
  availabilityStatus?: string;
  thumbnail?: string;
  [key: string]: unknown;
};

export type PageLimit = 12 | 0;

export type GetProductsArgs = {
  limit: PageLimit;
  skip?: number;
  sortBy?: SortField;
  order?: SortOrder;
};

export type SearchProductsArgs = {
  q: string;
  limit: PageLimit;
  skip?: number;
};

export type GetProductsByCategoryArgs = {
  slug: string;
  limit: PageLimit;
  skip?: number;
};

export type ProductPageResponse = {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
};

export type UpdateProductRequest = {
  title: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  discountPercentage: number;
  variations: Variation[];
  weight: number;
  dimensions: Dimensions;
  requiresSpecialHandling: boolean;
  hazardousMaterialDisclaimer?: boolean;
  specialShippingNotes?: string;
};

export type CreateProductRequest = UpdateProductRequest;

export type CreateProductResponse = {
  ok: true;
};

export type DeleteProductResponse = {
  id: number;
  title: string;
};

export type FiltersState = {
  search: string;
  category: string | null;
  sort: SortValue | null;
  page: number;
};
