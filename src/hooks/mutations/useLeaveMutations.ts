import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { ApiErrorResponse } from "@/types";
import { Leave } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

interface VerifyLeavePayload {
  id: number | string;
  status: "Approved" | "Rejected";
}

export const useVerifyLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, VerifyLeavePayload>({
    mutationFn: async (data) => {
      return await leaveService.verifyLeave(data.id, { status: data.status });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaveDetail(variables.id) });
    }
  });
};

export const useCreateLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, FormData>({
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

  return useMutation<AxiosResponse<Leave>, AxiosError<ApiErrorResponse>, FormData>({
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

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await leaveService.deleteLeave(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    },
  });
};
