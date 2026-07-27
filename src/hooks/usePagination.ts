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
    if (typeof meta.current_page === "number") setCurrentPage(meta.current_page);
    if (typeof meta.per_page === "number") setPerPageState(meta.per_page);
    if (typeof meta.total === "number") setTotal(meta.total);
    if (typeof meta.last_page === "number") setLastPage(meta.last_page);
    if (typeof meta.from === "number") setFrom(meta.from);
    if (typeof meta.to === "number") setTo(meta.to);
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
