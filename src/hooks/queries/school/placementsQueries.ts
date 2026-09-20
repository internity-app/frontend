import { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from "@/constants/queryKeys";
import { Company, InternshipPlacement, QueryParams } from "@/types";
import { placementsService } from "@/services";

export function useGraduationPlacementsQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.graduation(params),
    () => placementsService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function usePlacementsQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.placements(params),
    () => placementsService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function usePlacementDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<InternshipPlacement | null>({
    queryKey: queryKeys.placementDetail(Number(id || 0)),
    queryFn: async (): Promise<InternshipPlacement | null> => {
      if (!id) return null;
      const res = await placementsService.getPlacementById(id);
      return (res.data as unknown as InternshipPlacement) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function usePlacementOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<InternshipPlacement>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.placements(params),
        queryFn: () => placementsService.getPlacements(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((p: InternshipPlacement) => {
        const studentName = p.student?.full_name || "Siswa";
        const nis = p.student?.student_number || p.student?.nis ? `NIS: ${p.student?.student_number || p.student?.nis}` : "";
        const companyName = p.company?.name ? `(${p.company.name})` : "";
        const sublabel = [nis, companyName].filter(Boolean).join(" ");

        return {
          value: String(p.id),
          label: studentName,
          sublabel: sublabel || undefined,
          raw: p,
        };
      });
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for School Supervisor dropdown options.
 * Queries backend: /v1/school/supervisors?search=...&per_page=...
 */

export function useRecommendedCompanyOptionsFetcher(majorId?: number) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Company>[]> => {
      if (!majorId) return [];
      const params: QueryParams = {
        major_id: majorId,
        search: search.trim() || undefined,
        per_page,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.recommendedCompanies(params),
        queryFn: () => placementsService.getRecommendedCompanies(params),
        staleTime: 30000,
      });

      const rawList = res.data?.data || res.data || [];
      const list: Company[] = Array.isArray(rawList) ? rawList : [];
      return list.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel:
          c.available_quota !== undefined
            ? `Sisa Kuota: ${c.available_quota}`
            : `Kuota: ${c.student_quota || 0}`,
        raw: c,
      }));
    },
    [queryClient, majorId]
  );
}


