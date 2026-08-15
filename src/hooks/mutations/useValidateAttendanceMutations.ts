import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiErrorResponse, ApiResponse, AttendanceRecord } from "@/types";
import { AxiosError } from "axios";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: VerifyAttendanceFormData }>({
    mutationFn: async ({ id, data }) => {
      const res = await attendanceService.verifyAttendance(id, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Status verifikasi presensi berhasil disimpan.");
    },
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: ForceCheckoutFormData }>({
    mutationFn: async ({ id, data }) => {
      const res = await attendanceService.forceCheckout(id, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Presensi siswa berhasil dicheckout paksa.");
    },
  });
}

export function useManualAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, ManualAttendanceFormData>({
    mutationFn: async (data) => {
      const res = await attendanceService.manualCheckin(data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Presensi manual berhasil disimpan.");
    },
  });
}
