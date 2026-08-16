import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { ApiErrorResponse, ApiResponse } from "@/types";
import { Leave } from "@/types/attendance";
import { AxiosError, AxiosResponse } from "axios";

interface VerifyLeavePayload {
  id: number | string;
  status: "Approved" | "Rejected";
}

export const useVerifyLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<Leave>>, AxiosError<ApiErrorResponse>, VerifyLeavePayload>({
    mutationFn: async (data) => {
      return await leaveService.verifyLeave(data.id, { status: data.status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    }
  });
};
