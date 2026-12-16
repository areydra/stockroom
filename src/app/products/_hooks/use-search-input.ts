"use client";

import { useEffect, useRef, useState } from "react";

import { SEARCH_DEBOUNCE_MS } from "@/constants/inventory";
import { setSearch } from "@/store/filters-slice";
import { useAppDispatch, useAppSelector } from "@/store/typed-hooks";

export type SearchInputState = {
  value: string;
  onChange: (next: string) => void;
  onClear: () => void;
};

export function useSearchInput(): SearchInputState {
  const dispatch = useAppDispatch();
  const committedSearch = useAppSelector((state) => state.filters.search);
  const committedRef = useRef(committedSearch);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [draft, setDraft] = useState(committedSearch);

  useEffect(
    function trackCommittedSearch() {
      committedRef.current = committedSearch;
    },
    [committedSearch],
  );

  useEffect(
    function syncDraftFromCommittedSearch() {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setDraft((current) => (current.trim() === committedSearch ? current : committedSearch));
    },
    [committedSearch],
  );

  useEffect(function clearTimerOnUnmount() {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  function onChange(next: string) {
    setDraft(next);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(function commitSearch() {
      timerRef.current = null;
      const trimmed = next.trim();
      if (trimmed !== committedRef.current) {
        dispatch(setSearch(trimmed));
      }
    }, SEARCH_DEBOUNCE_MS);
  }

  function onClear() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDraft("");
    dispatch(setSearch(""));
  }

  return { value: draft, onChange, onClear };
}
