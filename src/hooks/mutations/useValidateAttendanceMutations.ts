import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, ApiResponse, AttendanceRecord } from "@/types";
import { AxiosResponse, AxiosError } from "axios";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<AttendanceRecord>>, AxiosError<ApiErrorResponse>, { id: number | string; data: VerifyAttendanceFormData }>({
    mutationFn: async ({ id, data }) => {
      return await attendanceService.verifyAttendance(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
    },
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<AttendanceRecord>>, AxiosError<ApiErrorResponse>, { id: number | string; data: ForceCheckoutFormData }>({
    mutationFn: async ({ id, data }) => {
      return await attendanceService.forceCheckout(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
    },
  });
}

export function useManualAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<AttendanceRecord>>, AxiosError<ApiErrorResponse>, ManualAttendanceFormData>({
    mutationFn: async (data) => {
      return await attendanceService.manualCheckin(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
    },
  });
}
