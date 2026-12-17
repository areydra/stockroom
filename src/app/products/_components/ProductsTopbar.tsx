import { Icon } from "@/components/Icon";
import { StockroomBrand } from "@/components/products/StockroomBrand";
import { ButtonLink } from "@/components/ui/ButtonLink";

export function ProductsTopbar() {
  return (
    <header className="w-full">
      <div className="mx-auto flex w-full max-w-[1024px] items-center justify-between gap-4 px-4 py-4 md:px-6 lg:items-start lg:px-0 lg:pt-5 lg:pb-3">
        <div className="flex min-w-0 flex-col">
          <StockroomBrand />
          <h1
            tabIndex={-1}
            className="mt-2 text-h3 text-ink-950 lg:text-h1"
          >
            Products
          </h1>
          <p className="mt-1 truncate text-small text-ink-500">Product directory</p>
        </div>
        <ButtonLink
          href="/products/new"
          variant="primary"
          size="compact"
          className="w-[132px] shrink-0 lg:mt-[39px]"
        >
          <Icon
            name="plus"
            className="size-4"
          />
          New product
        </ButtonLink>
      </div>
    </header>
  );
}
