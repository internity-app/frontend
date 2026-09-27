import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { StudentOverride, ApiErrorResponse, StoreStudentOverridePayload } from "@/types";
import { AxiosResponse, AxiosError } from "axios";
import { scheduleOverridesService } from "@/services/student/scheduleOverridesService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useOverrideStudentScheduleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<StudentOverride>, AxiosError<ApiErrorResponse>, StoreStudentOverridePayload>({
    mutationFn: async (payload: StoreStudentOverridePayload) => {
      return await scheduleOverridesService.overrideStudentSchedule(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      toast.success("Jadwal khusus siswa berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
