import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService } from "@/services";
import { Attendance } from "@/types";
export function useValidateAttendanceQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Attendance>(
    queryKeys.validateAttendance(params),
    () => attendanceService.getAttendanceValidationList(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
