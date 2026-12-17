import { NewProductHeader } from "./_components/NewProductHeader";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New product",
};

export default function NewProductRoute() {
  return (
    <>
      <NewProductHeader />
      <main className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0" />
    </>
  );
}
