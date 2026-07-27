"use client";

import { useState, useCallback, useEffect } from "react";
import { getErrorMessage } from "@/lib/utils";

export function useAsyncFetch<T>(
  fetcherFn: () => Promise<T>,
  autoFetch = true,
  dependencies: unknown[] = []
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcherFn();
      setData(result);
      return result;
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [fetcherFn]);

  useEffect(() => {
    if (autoFetch) {
      execute();
    }
    // eslint-disable-next-deps
  }, dependencies);

  return {
    data,
    isLoading,
    error,
    refetch: execute,
    setData,
  };
}
