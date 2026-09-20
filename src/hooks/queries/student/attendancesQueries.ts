import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, QueryParams } from "@/types";
import { attendancesService } from "@/services/student/attendancesService";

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


