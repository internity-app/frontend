import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { ApiErrorResponse, ApiResponse } from "@/types";
import { Leave } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

interface VerifyLeavePayload {
  id: number | string;
  status: "Approved" | "Rejected";
}

export const useVerifyLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Leave }>, AxiosError<ApiErrorResponse>, VerifyLeavePayload>({
    mutationFn: async (data) => {
      return await leaveService.verifyLeave(data.id, { status: data.status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    }
  });
};

export const useCreateLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<Leave>>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data) => {
      return await leaveService.createLeave(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    }
  });
};

export const useUpdateLeaveMutation = (id: number | string) => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<Leave>>, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (data) => {
      return await leaveService.updateLeave(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaveDetail(id) });
    }
  });
};

export const useDeleteLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await leaveService.deleteLeave(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    },
  });
};
