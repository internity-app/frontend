import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { StudentOverride, ApiErrorResponse, StoreStudentOverridePayload } from "@/types";
import { AxiosResponse, AxiosError } from "axios";
import { scheduleOverridesService } from "@/services/student/scheduleOverridesService";

export function useOverrideStudentScheduleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<StudentOverride>, AxiosError<ApiErrorResponse>, StoreStudentOverridePayload>({
    mutationFn: async (payload: StoreStudentOverridePayload) => {
      return await scheduleOverridesService.overrideStudentSchedule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}
