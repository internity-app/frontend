import { useQuery } from "@tanstack/react-query";
import { AxiosResponse, AxiosError } from "axios";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, StudentScheduleResponse, ApiErrorResponse, StudentMonthlySchedule } from "@/types";
import { scheduleOverridesService } from "@/services/student/scheduleOverridesService";

export function useStudentScheduleQuery(params?: QueryParams) {
  return useQuery<AxiosResponse<StudentScheduleResponse>, AxiosError<ApiErrorResponse>, StudentScheduleResponse>({
    queryKey: queryKeys.studentSchedule(params),
    queryFn: () => scheduleOverridesService.getStudentSchedule(params),
    select: (response) => response.data,
    placeholderData: (previousData) => previousData,
  });
}

export function useGuardianChildScheduleQuery(studentId?: number | string, params?: QueryParams) {
  return useQuery<AxiosResponse<StudentScheduleResponse>, AxiosError<ApiErrorResponse>, StudentScheduleResponse>({
    queryKey: queryKeys.guardianSchedule(studentId, params),
    queryFn: () => scheduleOverridesService.getGuardianChildSchedule(studentId, params),
    select: (response) => response.data,
    enabled: Boolean(studentId),
    placeholderData: (previousData) => previousData,
  });
}

export function useStudentMonthlySchedulesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<StudentMonthlySchedule | null>({
    queryKey: [...queryKeys.schedules(), "monthly", params],
    queryFn: async () => {
      const res = await scheduleOverridesService.getStudentSchedule(params);
      return (res.data as unknown as StudentMonthlySchedule) || null;
    },
    enabled,
  });
}
