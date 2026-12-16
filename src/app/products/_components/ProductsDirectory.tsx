"use client";

import { useState } from "react";

import { selectFilters } from "@/store/filters-slice";
import { useAppSelector } from "@/store/typed-hooks";
import { selectViewMode } from "@/store/ui-slice";

import { useProductsQueryParams } from "../_hooks/use-products-query-params";
import { buildQueryPlan } from "../_lib/query-plan";

import { ProductsListSkeleton } from "./ProductsListSkeleton";
import { ProductsPagination } from "./ProductsPagination";
import { ProductsResults } from "./ProductsResults";
import { ProductsToolbar } from "./ProductsToolbar";

import type { DirectoryMeta } from "../_lib/results-state";

const INITIAL_META: DirectoryMeta = { total: null, categorySlugs: null };

export function ProductsDirectory() {
  const [meta, setMeta] = useState<DirectoryMeta>(INITIAL_META);
  const { ready } = useProductsQueryParams({
    total: meta.total,
    categorySlugs: meta.categorySlugs,
  });
  const filters = useAppSelector(selectFilters);
  const viewMode = useAppSelector(selectViewMode);
  const plan = buildQueryPlan(filters);

  return (
    <main className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0">
      <ProductsToolbar />
      <div className="mt-6 md:mt-5 lg:mt-4">
        {ready ? (
          <ProductsResults
            plan={plan}
            filters={filters}
            viewMode={viewMode}
            onMeta={setMeta}
          />
        ) : (
          <>
            <ProductsListSkeleton viewMode={viewMode} />
            <ProductsPagination
              page={filters.page}
              total={0}
              disabled
            />
          </>
        )}
      </div>
    </main>
  );
}
