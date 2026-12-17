export type DirectoryMeta = {
  planKey: string | null;
  total: number | null;
  categorySlugs: readonly string[] | null;
};

export const INITIAL_DIRECTORY_META: DirectoryMeta = {
  planKey: null,
  total: null,
  categorySlugs: null,
};

export type ResultsViewState = "loading" | "error" | "clamped" | "empty" | "ready";

export type CommittedRange = {
  page: number;
  total: number;
};

export type ResultsViewStateInput = {
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
  derivedTotal: number | null;
  page: number;
  totalPages: number;
};

export function deriveViewState({
  isFetching,
  isError,
  isSuccess,
  derivedTotal,
  page,
  totalPages,
}: ResultsViewStateInput): ResultsViewState {
  if (isFetching) return "loading";
  if (isError) return "error";
  if (isSuccess && derivedTotal !== null && page > totalPages) return "clamped";
  if (isSuccess && derivedTotal === 0) return "empty";
  if (isSuccess && derivedTotal !== null) return "ready";
  return "loading";
}

export type PaginationModel = {
  page: number;
  total: number;
  disabled: boolean;
};

export type PaginationModelInput = {
  state: ResultsViewState;
  page: number;
  derivedTotal: number | null;
  lastCommitted: CommittedRange | null;
};

export function getPaginationModel({
  state,
  page,
  derivedTotal,
  lastCommitted,
}: PaginationModelInput): PaginationModel {
  if (state === "ready" && derivedTotal !== null) {
    return { page, total: derivedTotal, disabled: false };
  }
  if (state === "empty") {
    return { page: 1, total: 0, disabled: true };
  }
  if (lastCommitted !== null) {
    return { page: lastCommitted.page, total: lastCommitted.total, disabled: true };
  }
  return { page, total: 0, disabled: true };
}
