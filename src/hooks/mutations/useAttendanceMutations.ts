import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services/attendanceService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, ApiErrorResponse, QueryParams } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { handleAsyncExport } from "@/lib/export";
import { VerifyAttendanceFormData, ForceCheckoutFormData, ManualAttendanceFormData } from "@/schemas";

export function useCheckInMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (data) => attendanceService.checkIn(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
    },
  });
}

export function useCheckOutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (data) => attendanceService.checkOut(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
    },
  });
}

export function useVerifyAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: VerifyAttendanceFormData }>({
    mutationFn: async ({ id, data }) => {
      return await attendanceService.verifyAttendance(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.attendanceDetail(variables.id) });
      }
    },
  });
}

export function useForceCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, { id: number | string; data: ForceCheckoutFormData }>({
    mutationFn: async ({ id, data }) => {
      return await attendanceService.forceCheckout(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.attendanceDetail(variables.id) });
      }
    },
  });
}

export function useManualAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AttendanceRecord>, AxiosError<ApiErrorResponse>, ManualAttendanceFormData>({
    mutationFn: async (data) => {
      return await attendanceService.manualCheckin(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
    },
  });
}

export function useExportAttendanceReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, QueryParams>({
    mutationFn: async (params) => {
      await handleAsyncExport({
        triggerExport: () => attendanceService.exportAttendanceReport(params),
      });
    },
  });
}
