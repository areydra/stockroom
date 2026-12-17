import { StockroomBrand } from "@/components/products/StockroomBrand";

export function NewProductHeader() {
  return (
    <header className="mx-auto w-full max-w-[1024px] px-4 pt-4 md:px-6 md:pt-5 lg:px-0 lg:pt-6">
      <StockroomBrand />
      <h1
        tabIndex={-1}
        className="mt-2 text-h1 text-ink-950 md:mt-1.5 lg:mt-2"
      >
        New product
      </h1>
      <p className="mt-1 hidden text-small text-ink-500 lg:block">
        Draft saves automatically. Leave and come back any time.
      </p>
    </header>
  );
}
