import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService } from "@/services";

export function useValidateAttendanceQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.validateAttendance(params),
    queryFn: async () => {
      const res = await attendanceService.getAttendanceValidationList(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
