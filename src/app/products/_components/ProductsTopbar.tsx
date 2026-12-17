import { Icon } from "@/components/Icon";

export function ProductsTopbar() {
  return (
    <header className="w-full">
      <div className="mx-auto w-full max-w-[1024px] px-4 py-4 md:px-6 lg:px-0 lg:pt-5 lg:pb-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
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
