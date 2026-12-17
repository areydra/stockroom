"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { PAGE_SIZE } from "@/constants/inventory";
import { useProductCategories } from "@/hooks/use-product-categories";
import type { RootState } from "@/store";
import { productsApi } from "@/store/api/products-api";
import { selectSessionLocalCreated } from "@/store/product-draft-slice";
import { useAppSelector } from "@/store/typed-hooks";
import type { Category, FiltersState, Product } from "@/types/product.types";
import type { GetProductsArgs } from "@/types/product.types";

import { getTotalPages } from "../_lib/pagination";
import { applyClientStage, toFullListPlan, type QueryPlan } from "../_lib/query-plan";
import {
  deriveViewState,
  getPaginationModel,
  type CommittedRange,
  type DirectoryMeta,
  type PaginationModel,
  type ResultsViewState,
} from "../_lib/results-state";
import {
  isSessionLocalProduct,
  matchesSessionSearch,
  mergeSessionOverlayProducts,
} from "../_lib/session-overlay";

import { useActiveProductsQuery } from "./use-active-products-query";

export type ProductsResultsModelInput = {
  plan: QueryPlan;
  filters: FiltersState;
  onMeta: Dispatch<SetStateAction<DirectoryMeta>>;
};

export type ProductsResultsModel = {
  state: ResultsViewState;
  visibleProducts: readonly Product[];
  categories: readonly Category[] | undefined;
  pagination: PaginationModel;
  retry: () => void;
};

const INITIAL_REPORT_KEY = "";
const DEFAULT_PAGE_ARGS: GetProductsArgs = { limit: PAGE_SIZE, skip: 0 };

function selectCachedDefaultPage(state: RootState) {
  return productsApi.endpoints.getProducts.select(DEFAULT_PAGE_ARGS)(state).data;
}

export function useProductsResultsModel({
  plan,
  filters,
  onMeta,
}: ProductsResultsModelInput): ProductsResultsModel {
  const sessionLocalCreated = useAppSelector(selectSessionLocalCreated);
  const defaultPage = useAppSelector(selectCachedDefaultPage);
  const hasFilterOrSort =
    filters.search.trim().length > 0 || filters.category !== null || filters.sort !== null;
  const overlayActive = sessionLocalCreated && hasFilterOrSort;
  const queryPlan = overlayActive ? toFullListPlan(plan) : plan;
  const active = useActiveProductsQuery(queryPlan);
  const { categories, categorySlugs } = useProductCategories();

  const sessionProducts =
    overlayActive && defaultPage !== undefined
      ? defaultPage.products
          .filter(isSessionLocalProduct)
          .filter((product) => matchesSessionSearch(product, filters.search))
      : [];
  const pageData = active.data;
  const mergedProducts =
    overlayActive && pageData !== undefined
      ? mergeSessionOverlayProducts(sessionProducts, pageData.products)
      : pageData?.products;
  const clientStage =
    mergedProducts !== undefined && queryPlan.mode === "client"
      ? applyClientStage(mergedProducts, filters)
      : null;
  const visibleProducts: readonly Product[] =
    pageData === undefined
      ? []
      : clientStage !== null
        ? clientStage.products
        : pageData.products.length > PAGE_SIZE
          ? pageData.products.slice(0, PAGE_SIZE)
          : pageData.products;
  const derivedTotal =
    pageData === undefined ? null : clientStage !== null ? clientStage.total : pageData.total;

  const planKey = JSON.stringify(plan);
  const reportKey = JSON.stringify([planKey, derivedTotal, categorySlugs]);
  const reportedMetaRef = useRef(INITIAL_REPORT_KEY);

  useEffect(
    function reportDirectoryMeta() {
      if (reportedMetaRef.current === reportKey) return;
      reportedMetaRef.current = reportKey;
      onMeta({ planKey, total: derivedTotal, categorySlugs });
    },
    [reportKey, planKey, derivedTotal, categorySlugs, onMeta],
  );

  const totalPages = derivedTotal === null ? 1 : getTotalPages(derivedTotal);
  const state = deriveViewState({
    isFetching: active.isFetching,
    isError: active.isError,
    isSuccess: active.isSuccess,
    derivedTotal,
    page: filters.page,
    totalPages,
  });

  const [lastCommitted, setLastCommitted] = useState<CommittedRange | null>(null);

  useEffect(
    function rememberCommittedResult() {
      if (active.isSuccess && derivedTotal !== null && derivedTotal > 0) {
        setLastCommitted((previous) =>
          previous && previous.page === filters.page && previous.total === derivedTotal
            ? previous
            : { page: filters.page, total: derivedTotal },
        );
      }
    },
    [active.isSuccess, filters.page, derivedTotal],
  );

  const pagination = getPaginationModel({
    state,
    page: filters.page,
    derivedTotal,
    lastCommitted,
  });

  function retry() {
    void active.refetch();
  }

  return { state, visibleProducts, categories, pagination, retry };
}
