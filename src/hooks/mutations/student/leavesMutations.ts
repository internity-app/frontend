import { useMutation, useQueryClient } from "@tanstack/react-query";
import { leavesService } from "@/services/student/leavesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, Leave } from "@/types";
import { LeaveFormData, VerifyLeaveInput } from "@/schemas/student/leaveSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateLeaveMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, FormData | LeaveFormData>({
    mutationFn: (data: FormData | LeaveFormData) => leavesService.createLeave(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      toast.success("Izin berhasil diajukan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateLeaveMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, { id: number | string; payload: FormData | LeaveFormData }>({
    mutationFn: ({ id, payload }) => leavesService.updateLeave(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaveDetail(variables.id) });
      toast.success("Izin berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteLeaveMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => leavesService.deleteLeave(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      toast.success("Izin berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useVerifyLeaveMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, { id: number | string; payload: VerifyLeaveInput }>({
    mutationFn: ({ id, payload }) => leavesService.verifyLeave(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaveDetail(variables.id) });
      toast.success("Izin berhasil diverifikasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
