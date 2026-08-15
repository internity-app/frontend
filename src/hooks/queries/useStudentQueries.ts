import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, QueryParams, DailyReport, Attendance, StudentMonthlySchedule } from "@/types";

export function useStudentsQuery(params?: QueryParams) {
  return usePaginatedQuery<Student>(
    queryKeys.students(params as Record<string, unknown>),
    () => studentService.getStudents(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await studentService.getStudentById(id);
      return res.data?.data || res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useStudentDailyReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    [...queryKeys.students(params as Record<string, unknown>), "daily-reports"],
    () => studentService.getDailyReports(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useStudentAttendancesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Attendance>(
    [...queryKeys.students(params as Record<string, unknown>), "attendances"],
    () => studentService.getAttendances(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useStudentMonthlySchedulesQuery(params?: QueryParams, enabled = true) {
  return useQuery<StudentMonthlySchedule | null>({
    queryKey: [...queryKeys.schedules(), "monthly", params],
    queryFn: async () => {
      const res = await studentService.getMonthlySchedules(params);
      return res.data || null;
    },
    enabled,
  });
}

