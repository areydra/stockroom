"use client";

import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/Button";

import { CategorySelect } from "./CategorySelect";
import { FilterDrawer } from "./FilterDrawer";
import { SearchField } from "./SearchField";
import { SortSelect } from "./SortSelect";
import { ViewToggle } from "./ViewToggle";

export function ProductsToolbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  useEffect(
    function restoreFocusAfterDrawerClose() {
      if (drawerOpen || !restoreFocusRef.current) return;
      restoreFocusRef.current = false;
      filtersButtonRef.current?.focus();
    },
    [drawerOpen],
  );

  function openFilterDrawer() {
    restoreFocusRef.current = false;
    setDrawerOpen(true);
  }

  function closeFilterDrawer() {
    restoreFocusRef.current = true;
    setDrawerOpen(false);
  }

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3 md:mt-4">
        <SearchField className="min-w-0 flex-1 basis-full md:max-w-[448px] md:basis-0" />
        <CategorySelect className="hidden w-40 md:block lg:w-50" />
        <SortSelect className="hidden w-30 md:block lg:w-45" />
        <Button
          ref={filtersButtonRef}
          variant="secondary"
          onClick={openFilterDrawer}
          className="h-11 w-26 shrink-0 px-3 md:hidden"
        >
          <Icon
            name="filters"
            className="size-4"
          />
          Filters
        </Button>
        <div className="ml-auto shrink-0">
          <ViewToggle />
        </div>
      </div>
      {drawerOpen ? <FilterDrawer onClose={closeFilterDrawer} /> : null}
    </>
  );
}
