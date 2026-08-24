import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { attendanceService } from "@/services";
import { AttendanceRecord, QueryParams } from "@/types";

export function useValidateAttendanceQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<AttendanceRecord>(
    queryKeys.validateAttendance(params),
    () => attendanceService.getAttendances(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}
