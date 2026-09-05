import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { monitoringService, systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import {
  Student,
  QueryParams,
  DailyReport,
  Attendance,
  StudentMonthlySchedule,
  ImportBatchItem,
} from "@/types";

export function useMonitoringStudentsQuery(
  params?: QueryParams,
  options?: Omit<import("@tanstack/react-query").UseQueryOptions<import("@/types").PaginatedResponse<Student>>, "queryKey" | "queryFn">,
) {
  return usePaginatedQuery<Student>(
    queryKeys.students(params),
    () => monitoringService.getStudents(params),
    { placeholderData: (previousData) => previousData, ...options },
  );
}

export function useMonitoringStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await monitoringService.getStudentById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useMonitoringDailyReportsQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<DailyReport>(
    [...queryKeys.students(params), "daily-reports"],
    () => monitoringService.getDailyReports(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useMonitoringAttendancesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<Attendance>(
    [...queryKeys.students(params), "attendances"],
    () => monitoringService.getAttendances(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useMonitoringMonthlySchedulesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<StudentMonthlySchedule | null>({
    queryKey: [...queryKeys.schedules(), "monthly", params],
    queryFn: async () => {
      const res = await monitoringService.getMonthlySchedules(params);
      return res.data || null;
    },
    enabled,
  });
}

export const useStudentsQuery = useMonitoringStudentsQuery;

export function useImportStatusQuery(id: number | string | null, enabled = true) {
  return useQuery<ImportBatchItem | null>({
    queryKey: queryKeys.importStatus(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await systemService.getImportStatus(id);
      return res.data?.data || res.data || null;
    },
    enabled: Boolean(id) && enabled,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 2000;
      if (data.status === "completed" || data.status === "failed") return false;
      return 2000;
    },
  });
}
