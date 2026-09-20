import { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from "@/constants/queryKeys";
import { CompanySupervisor, Feedback, QueryParams, SchoolSupervisor } from "@/types";
import { companiesService, schoolSupervisorsService } from "@/services";
import { feedbacksService } from "@/services/school/feedbacksService";

export function useCompanySupervisorsQuery(
  companyId: number | string | null,
  params?: QueryParams,
  enabled: boolean = true,
) {
  return useQuery<CompanySupervisor[]>({
    queryKey: [...queryKeys.staffs(params), "company-supervisors", companyId || 0],
    queryFn: async () => {
      if (!companyId) return [];
      const res = await companiesService.getSchoolCompanySupervisors(companyId, params);
      return res.data?.data || [];
    },
    enabled: Boolean(companyId) && enabled,
  });
}

export function useSchoolFeedbackSupervisorDetailQuery(
  id: number | string | null,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.schoolFeedbackSupervisorDetail(id ?? "", params),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbacksService.getSchoolFeedbackResponseById(id, params);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSupervisorOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<SchoolSupervisor>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.supervisors(params),
        queryFn: () => schoolSupervisorsService.getSupervisors(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((s: SchoolSupervisor) => ({
        value: String(s.id),
        label: s.full_name || s.user?.full_name || "Guru",
        sublabel: s.employee_number ? `NIP: ${s.employee_number}` : undefined,
        raw: s,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Guardian dropdown options.
 * Queries backend: /v1/school/guardians?search=...&per_page=...
 */



