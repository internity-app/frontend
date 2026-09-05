import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import {
  AcademicYear,
  InternshipPeriod,
  SchoolSupervisor,
  QueryParams,
} from "@/types";

export function useAcademicYearsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AcademicYear>(
    queryKeys.academicYears(params),
    () => academicService.getAcademicYears(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAcademicYearDetailQuery(id: number | string | null) {
  return useQuery<AcademicYear | null>({
    queryKey: queryKeys.academicYearDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getAcademicYearById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useInternshipPeriodsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPeriod>(
    queryKeys.periods(params),
    () => academicService.getInternshipPeriods(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useInternshipPeriodDetailQuery(id: number | string | null) {
  return useQuery<InternshipPeriod | null>({
    queryKey: queryKeys.periodDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getInternshipPeriodById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery(params?: QueryParams, enabled = true) {
  return useQuery<{ data: SchoolSupervisor[] }>({
    queryKey: queryKeys.supervisors(params),
    queryFn: async () => {
      const res = await academicService.getSupervisors(params);
      return { data: res.data.data || [] };
    },
    enabled,
  });
}
