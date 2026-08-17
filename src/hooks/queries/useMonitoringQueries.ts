import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { monitoringService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, QueryParams, DailyReport, Attendance, StudentMonthlySchedule } from "@/types";

export function useMonitoringStudentsQuery(params?: QueryParams) {
  return usePaginatedQuery<Student>(
    queryKeys.students(params as Record<string, unknown>),
    () => monitoringService.getStudents(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useMonitoringStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await monitoringService.getStudentById(id);
      return res.data?.data || res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useMonitoringDailyReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    [...queryKeys.students(params as Record<string, unknown>), "daily-reports"],
    () => monitoringService.getDailyReports(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useMonitoringAttendancesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Attendance>(
    [...queryKeys.students(params as Record<string, unknown>), "attendances"],
    () => monitoringService.getAttendances(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useMonitoringMonthlySchedulesQuery(params?: QueryParams, enabled = true) {
  return useQuery<StudentMonthlySchedule | null>({
    queryKey: [...queryKeys.schedules(), "monthly", params],
    queryFn: async () => {
      const res = await monitoringService.getMonthlySchedules(params);
      return res.data || null;
    },
    enabled,
  });
}

