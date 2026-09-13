import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { attendanceService } from "@/services/attendanceService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, QueryParams } from "@/types";

export function useAttendancesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AttendanceRecord>(
    queryKeys.attendances(params),
    () => attendanceService.getAttendances(params),
    { enabled },
  );
}

export function useTodayAttendanceQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.attendanceToday(),
    queryFn: async () => {
      const res = await attendanceService.getToday();
      return res.data || null;
    },
    enabled,
  });
}

