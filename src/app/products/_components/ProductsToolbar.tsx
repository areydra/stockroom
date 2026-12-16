"use client";

import { SearchField } from "./SearchField";
import { ViewToggle } from "./ViewToggle";

export function ProductsToolbar() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 md:mt-4">
      <SearchField className="min-w-0 flex-1 basis-full md:max-w-[448px] md:basis-0" />
      <div className="ml-auto shrink-0">
        <ViewToggle />
      </div>
    </div>
  );
}
