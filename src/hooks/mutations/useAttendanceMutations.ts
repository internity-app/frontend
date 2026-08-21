import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/services/attendanceService";
import { queryKeys } from "@/constants/queryKeys";
import { AttendanceRecord, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCheckInMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: AttendanceRecord }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (data) => attendanceService.checkIn(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
    },
  });
}

export function useCheckOutMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: AttendanceRecord }>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: (data) => attendanceService.checkOut(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendances() });
      queryClient.invalidateQueries({ queryKey: queryKeys.attendanceToday() });
    },
  });
}
