import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { attendanceService } from "@/services/attendanceService";
import { leaveService } from "@/services/leaveService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, Leave, QueryParams } from "@/types";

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

export function useLeaveDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<Leave | null>({
    queryKey: queryKeys.leaveDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await leaveService.getLeaveDetail(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}
