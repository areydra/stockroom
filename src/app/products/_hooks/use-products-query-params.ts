"use client";

import { useEffect, useRef, useState } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { PAGE_SIZE } from "@/constants/inventory";
import { clampPage, hydrateFromUrl, selectFilters } from "@/store/filters-slice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/store/typed-hooks";

import { getTotalPages } from "../_lib/pagination";
import { areFiltersEqual, buildProductsHref, parseUrlParams } from "../_lib/url-params";

export type ProductsQueryParamsOptions = {
  total?: number | null;
  categorySlugs?: readonly string[] | null;
};

export type ProductsQueryParamsState = {
  ready: boolean;
};

function currentUrlOf(pathname: string, searchString: string): string {
  return searchString.length > 0 ? `${pathname}?${searchString}` : pathname;
}

export function useProductsQueryParams(
  options: ProductsQueryParamsOptions = {},
): ProductsQueryParamsState {
  const { total = null, categorySlugs = null } = options;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const filters = useAppSelector(selectFilters);

  const searchString = searchParams.toString();
  const [ready, setReady] = useState(false);
  const hydratingRef = useRef(false);
  const replaceNextRef = useRef(false);
  const lastWrittenRef = useRef<string | null>(null);
  const categorySlugsRef = useRef(categorySlugs);

  useEffect(
    function trackCategorySlugs() {
      categorySlugsRef.current = categorySlugs;
    },
    [categorySlugs],
  );

  useEffect(
    function hydrateFiltersFromUrl() {
      const currentUrl = currentUrlOf(pathname, searchString);
      const parsed = parseUrlParams(new URLSearchParams(searchString), categorySlugsRef.current);
      const current = store.getState().filters;

      if (!areFiltersEqual(parsed, current)) {
        hydratingRef.current = true;
        dispatch(hydrateFromUrl(parsed));
      }

      const canonical = buildProductsHref(parsed);
      if (canonical !== currentUrl) {
        replaceNextRef.current = true;
      }

      setReady(true);
    },
    [searchString, pathname, dispatch, store],
  );

  useEffect(
    function validateCategorySlugAgainstResolvedList() {
      const slugs = categorySlugsRef.current;
      if (slugs === null) return;
      const current = store.getState().filters;
      if (current.category === null || slugs.includes(current.category)) return;
      replaceNextRef.current = true;
      dispatch(hydrateFromUrl({ ...current, category: null }));
    },
    [categorySlugs, dispatch, store],
  );

  useEffect(
    function mirrorFiltersToUrl() {
      if (!ready) return;

      const canonical = buildProductsHref(store.getState().filters);
      const currentUrl = currentUrlOf(pathname, searchString);

      if (canonical === currentUrl) {
        hydratingRef.current = false;
        replaceNextRef.current = false;
        lastWrittenRef.current = null;
        return;
      }

      if (lastWrittenRef.current === canonical) return;

      if (hydratingRef.current) {
        hydratingRef.current = false;
        replaceNextRef.current = false;
        lastWrittenRef.current = canonical;
        router.replace(canonical, { scroll: false });
        return;
      }

      if (replaceNextRef.current) {
        replaceNextRef.current = false;
        lastWrittenRef.current = canonical;
        router.replace(canonical, { scroll: false });
        return;
      }

      lastWrittenRef.current = canonical;
      router.push(canonical, { scroll: false });
    },
    [ready, filters, pathname, searchString, router, store],
  );

  useEffect(
    function clampPageToTotal() {
      if (!ready || total === null) return;
      const maxPage = getTotalPages(total, PAGE_SIZE);
      if (filters.page > maxPage) {
        replaceNextRef.current = true;
        dispatch(clampPage(maxPage));
      }
    },
    [ready, total, filters.page, dispatch],
  );

  return { ready };
}
