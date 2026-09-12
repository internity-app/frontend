import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { attendanceService } from "@/services/attendanceService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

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

export function useAttendanceDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  const queryClient = useQueryClient();

  return useQuery<AttendanceRecord | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.attendanceDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;

      // 1. Check if item is already in paginated queries in cache
      const cachedData = queryClient.getQueriesData<{ data?: AttendanceRecord[] }>({
        queryKey: ["attendances"],
      });
      for (const [, cache] of cachedData) {
        const found = cache?.data?.find((item) => String(item.id) === String(id));
        if (found) return found;
      }

      // 2. If not in cache, fetch recent attendances list and find by ID
      const res = await attendanceService.getAttendances({ per_page: 100 });
      const found = res.data.data.find((item) => String(item.id) === String(id));
      if (!found) {
        throw new Error("Data presensi tidak ditemukan.");
      }
      return found;
    },
    enabled: Boolean(id) && enabled,
  });
}
