"use client";

import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { useProductCategories } from "@/hooks/use-product-categories";
import type { Category, FiltersState, Product } from "@/types/product.types";

import { getTotalPages } from "../_lib/pagination";
import { applyClientStage, type QueryPlan } from "../_lib/query-plan";
import {
  deriveViewState,
  getPaginationModel,
  type CommittedRange,
  type DirectoryMeta,
  type PaginationModel,
  type ResultsViewState,
} from "../_lib/results-state";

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

function sameSlugs(previous: readonly string[] | null, next: readonly string[] | null): boolean {
  if (previous === next) return true;
  if (previous === null || next === null) return false;
  if (previous.length !== next.length) return false;
  return previous.every((slug, index) => slug === next[index]);
}

export function useProductsResultsModel({
  plan,
  filters,
  onMeta,
}: ProductsResultsModelInput): ProductsResultsModel {
  const active = useActiveProductsQuery(plan);
  const { categories, categorySlugs } = useProductCategories();

  const pageData = active.data;
  const clientStage =
    pageData !== undefined && plan.mode === "client"
      ? applyClientStage(pageData.products, filters)
      : null;
  const visibleProducts: readonly Product[] =
    pageData === undefined ? [] : clientStage !== null ? clientStage.products : pageData.products;
  const derivedTotal =
    pageData === undefined ? null : clientStage !== null ? clientStage.total : pageData.total;

  useEffect(
    function reportDirectoryMeta() {
      const planKey = JSON.stringify(plan);
      onMeta((previous) => {
        if (
          previous.planKey === planKey &&
          previous.total === derivedTotal &&
          sameSlugs(previous.categorySlugs, categorySlugs)
        ) {
          return previous;
        }
        return { planKey, total: derivedTotal, categorySlugs };
      });
    },
    [plan, derivedTotal, categorySlugs, onMeta],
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
