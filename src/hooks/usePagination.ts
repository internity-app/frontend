"use client";

import { useState, useCallback } from "react";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { PaginatedMeta } from "@/types";

export interface UsePaginationOptions {
  initialPage?: number;
  initialPerPage?: number;
}

export function usePagination(options?: UsePaginationOptions) {
  const [currentPage, setCurrentPage] = useState<number>(options?.initialPage || 1);
  const [perPage, setPerPageState] = useState<number>(options?.initialPerPage || DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState<number>(0);
  const [lastPage, setLastPage] = useState<number>(1);
  const [from, setFrom] = useState<number>(0);
  const [to, setTo] = useState<number>(0);

  const setPaginationMeta = useCallback((meta?: Partial<PaginatedMeta>) => {
    if (!meta) return;
    if (typeof meta.current_page === "number") {
      const pageVal = meta.current_page;
      setCurrentPage((prev) => (prev !== pageVal ? pageVal : prev));
    }
    if (typeof meta.per_page === "number") {
      const perPageVal = meta.per_page;
      setPerPageState((prev) => (prev !== perPageVal ? perPageVal : prev));
    }
    if (typeof meta.total === "number") {
      const totalVal = meta.total;
      setTotal((prev) => (prev !== totalVal ? totalVal : prev));
    }
    if (typeof meta.last_page === "number") {
      const lastPageVal = meta.last_page;
      setLastPage((prev) => (prev !== lastPageVal ? lastPageVal : prev));
    }
    if (typeof meta.from === "number") {
      const fromVal = meta.from;
      setFrom((prev) => (prev !== fromVal ? fromVal : prev));
    }
    if (typeof meta.to === "number") {
      const toVal = meta.to;
      setTo((prev) => (prev !== toVal ? toVal : prev));
    }
  }, []);

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, page));
  }, []);

  const setPerPage = useCallback((newPerPage: number) => {
    setPerPageState(newPerPage);
    setCurrentPage(1);
  }, []);

  const resetPagination = useCallback(() => {
    setCurrentPage(1);
    setPerPageState(options?.initialPerPage || DEFAULT_PAGE_SIZE);
    setTotal(0);
    setLastPage(1);
    setFrom(0);
    setTo(0);
  }, [options?.initialPerPage]);

  return {
    currentPage,
    perPage,
    total,
    lastPage,
    from,
    to,
    goToPage,
    setPerPage,
    setPaginationMeta,
    resetPagination,
    setCurrentPage,
  };
}
