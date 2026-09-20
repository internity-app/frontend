import { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from "@/constants/queryKeys";
import { Category, Major, QueryParams } from "@/types";
import { categoriesService, majorsService } from "@/services";

export function useCategoriesByMajorQuery(majorId: number | string | null | undefined) {
  const numId = majorId ? Number(majorId) : 0;
  return useQuery<Category[]>({
    queryKey: ["categories", "by-major", numId],
    queryFn: async () => {
      if (!numId) return [];
      const res = await categoriesService.getCategories({ major_id: numId, per_page: 100 });
      return res.data?.data || [];
    },
    enabled: Boolean(numId),
  });
}

export function useMajorsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Major>(
    queryKeys.majors(params),
    () => majorsService.getMajors(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useMajorDetailQuery(id: number | string | null) {
  return useQuery<Major | null>({
    queryKey: queryKeys.majorDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await majorsService.getMajorById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useMajorOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Major>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.majors(params),
        queryFn: () => majorsService.getMajors(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((m: Major) => ({
        value: String(m.id),
        label: m.code ? `${m.name} (${m.code})` : m.name,
        sublabel: m.description || undefined,
        raw: m,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Class dropdown options.
 * Queries backend: /v1/school/classes?search=...&per_page=...
 */



