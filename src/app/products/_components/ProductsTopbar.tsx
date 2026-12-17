import { StockroomBrand } from "@/components/products/StockroomBrand";

export function ProductsTopbar() {
  return (
    <header className="w-full">
      <div className="mx-auto w-full max-w-[1024px] px-4 py-4 md:px-6 lg:px-0 lg:pt-5 lg:pb-3">
        <div className="flex flex-col">
          <StockroomBrand />
          <h1
            tabIndex={-1}
            className="mt-2 text-h3 text-ink-950 lg:text-h1"
          >
            Products
          </h1>
          <p className="mt-1 text-small text-ink-500">Product directory</p>
        </div>
      </div>
    </header>
  );
}
