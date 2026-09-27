import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError, AxiosResponse } from "axios";
import { attendancesService } from "@/services/student/attendancesService";
import { 
  AttendanceRecord, 
  ApiErrorResponse,
  CheckInPayload, 
  CheckOutPayload, 
  VerifyAttendancePayload, 
  ForceCheckoutPayload, 
  ManualAttendancePayload 
} from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCheckInMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, FormData | CheckInPayload>({
    mutationFn: (data) => attendancesService.checkIn(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
      toast.success("Absen masuk berhasil");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useCheckOutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, FormData | CheckOutPayload>({
    mutationFn: (data) => attendancesService.checkOut(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
      toast.success("Absen keluar berhasil");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: VerifyAttendancePayload }>({
    mutationFn: async ({ id, data }) => {
      return await attendancesService.verifyAttendance(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.attendanceDetail(variables.id) });
      }
      toast.success("Absensi berhasil diverifikasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: ForceCheckoutPayload }>({
    mutationFn: async ({ id, data }) => {
      return await attendancesService.forceCheckout(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.attendanceDetail(variables.id) });
      }
      toast.success("Berhasil melakukan paksa absen keluar");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useManualAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, ManualAttendancePayload>({
    mutationFn: async (data) => {
      return await attendancesService.manualCheckin(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      toast.success("Absensi manual berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
