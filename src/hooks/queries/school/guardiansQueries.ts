import { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, Guardian, QueryParams, StudentScheduleResponse } from "@/types";
import { guardiansService } from "@/services";
import { scheduleOverridesService } from "@/services/student/scheduleOverridesService";
import { useCallback } from "react";
import { AxiosError, AxiosResponse } from "axios";

export function useGuardiansQuery(params?: QueryParams) {
  return usePaginatedQuery<Guardian>(
    queryKeys.guardians(params),
    () => guardiansService.getGuardians(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useGuardianDetailQuery(id: number | string | null) {
  return useQuery<Guardian | null>({
    queryKey: queryKeys.guardianDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await guardiansService.getGuardianById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useGuardianOptionsFetcher(defaultParams?: QueryParams) {
  const queryClient = useQueryClient();

  return useCallback(
    async ({ search, per_page = 20 }: { search: string; per_page?: number }): Promise<AsyncSelectOption<Guardian>[]> => {
      const params: QueryParams = {
        search: search.trim() || undefined,
        per_page,
        ...defaultParams,
      };

      const res = await queryClient.fetchQuery({
        queryKey: queryKeys.guardians(params),
        queryFn: () => guardiansService.getGuardians(params),
        staleTime: 30000,
      });

      const list = res.data?.data || [];
      return list.map((g: Guardian) => ({
        value: String(g.id),
        label: g.full_name ? `${g.full_name} (${g.relationship || "Wali"})` : `Wali #${g.id}`,
        sublabel: g.phone_number ? `Telp: ${g.phone_number}` : undefined,
        raw: g,
      }));
    },
    [queryClient, defaultParams]
  );
}

/**
 * Standardized TanStack Query fetcher hook for Major dropdown options.
 * Queries backend: /v1/school/majors?search=...&per_page=...
 */

export function useGuardianChildScheduleQuery(studentId?: number | string, params?: QueryParams) {
  return useQuery<AxiosResponse<StudentScheduleResponse>, AxiosError<ApiErrorResponse>, StudentScheduleResponse>({
    queryKey: queryKeys.guardianSchedule(studentId, params),
    queryFn: () => scheduleOverridesService.getGuardianChildSchedule(studentId, params),
    select: (response) => response.data,
    enabled: Boolean(studentId),
    placeholderData: (previousData) => previousData,
  });
}



