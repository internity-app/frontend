import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, QueryParams, ApiErrorResponse } from "@/types";
import { attendancesService } from "@/services/student/attendancesService";
import { AxiosError } from "axios";

export function useAttendancesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AttendanceRecord>(
    queryKeys.attendances(params),
    () => attendancesService.getAttendances(params),
    { enabled },
  );
}

export function useTodayAttendanceQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.attendanceToday(),
    queryFn: async () => {
      const res = await attendancesService.getToday();
      return res.data || null;
    },
    enabled,
  });
}

export function useAttendanceDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<AttendanceRecord | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.attendanceDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await attendancesService.getAttendanceById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}


