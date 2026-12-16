import { Icon } from "./ui/Icon";

export function ProductsTopbar() {
  return (
    <header className="w-full">
      <div className="mx-auto w-full max-w-[1024px] px-4 md:px-6 lg:px-0">
        <div className="flex h-15 items-center md:h-18 lg:block lg:h-32 lg:pt-5">
          <div className="hidden items-center gap-3 lg:flex lg:h-8">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-8 bg-ink-950 text-white"
            >
              <Icon
                name="grid"
                className="size-4"
              />
            </span>
            <span className="text-body font-bold text-ink-950">Stockroom</span>
          </div>
          <h1 className="text-h3 text-ink-950 lg:mt-2 lg:text-h1">Products</h1>
          <p className="hidden text-small text-ink-500 lg:mt-1 lg:block">Product directory</p>
        </div>
      </div>
    </header>
  );
}
