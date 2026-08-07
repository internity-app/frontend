import { useQuery } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AcademicYear, InternshipPeriod, PaginatedMeta, User } from "@/types";

export function useAcademicYearsQuery(params?: Record<string, unknown>) {
  return useQuery<{ data: AcademicYear[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.academicYears(params),
    queryFn: async () => {
      const res = await academicService.getAcademicYears(params);
      const resData = res.data as unknown as {
        data: AcademicYear[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const yearsList = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? yearsList.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: yearsList,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useAcademicYearDetailQuery(id: number | string | null) {
  return useQuery<AcademicYear | null>({
    queryKey: queryKeys.academicYearDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getAcademicYearById(id);
      return (res.data || null) as AcademicYear | null;
    },
    enabled: Boolean(id),
  });
}

export function useInternshipPeriodsQuery(params?: Record<string, unknown>) {
  return useQuery<{ data: InternshipPeriod[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.periods(params),
    queryFn: async () => {
      const res = await academicService.getInternshipPeriods(params);
      const resData = res.data as unknown as {
        data: InternshipPeriod[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const periodsList = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? periodsList.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: periodsList,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useInternshipPeriodDetailQuery(id: number | string | null) {
  return useQuery<InternshipPeriod | null>({
    queryKey: queryKeys.periodDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getInternshipPeriodById(id);
      return (res.data || null) as InternshipPeriod | null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery<{ data: User[] }>({
    queryKey: ["supervisors", params],
    queryFn: async () => {
      const res = await academicService.getSupervisors(params);
      const resData = res.data as unknown as { data: User[] } | User[];
      if (Array.isArray(resData)) return { data: resData };
      return { data: resData.data || [] };
    },
    enabled,
  });
}
