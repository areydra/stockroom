import { NewProductPage } from "./_components/NewProductPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New product",
};

export default function NewProductRoute() {
  return <NewProductPage />;
}
