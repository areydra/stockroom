import { ProductsDirectory } from "../_components/ProductsDirectory";
import { ProductsTopbar } from "../_components/ProductsTopbar";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products",
};

export default function ProductsPage() {
  return (
    <>
      <ProductsTopbar />
      <ProductsDirectory />
    </>
  );
}
