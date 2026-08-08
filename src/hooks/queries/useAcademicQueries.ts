import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AcademicYear, InternshipPeriod, User, SchoolSupervisor } from "@/types";

export function useAcademicYearsQuery(params?: Record<string, unknown>) {
  return usePaginatedQuery<AcademicYear>(
    queryKeys.academicYears(params),
    () => academicService.getAcademicYears(params),
    { placeholderData: (previousData) => previousData }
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

export function useInternshipPeriodsQuery(params?: Record<string, unknown>) {
  return usePaginatedQuery<InternshipPeriod>(
    queryKeys.periods(params),
    () => academicService.getInternshipPeriods(params),
    { placeholderData: (previousData) => previousData }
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

export function useSupervisorsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery<{ data: SchoolSupervisor[] }>({
    queryKey: queryKeys.supervisors(params),
    queryFn: async () => {
      const res = await academicService.getSupervisors(params);
      return { data: res.data.data || [] };
    },
    enabled,
  });
}
