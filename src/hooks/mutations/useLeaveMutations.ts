import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { toast } from "@/lib/toast";
import { ApiErrorResponse, ApiResponse } from "@/types";
import { Leave } from "@/types/attendance";
import { AxiosError } from "axios";

interface VerifyLeavePayload {
  id: number | string;
  status: "Approved" | "Rejected";
}

export const useVerifyLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Leave>, AxiosError<ApiErrorResponse>, VerifyLeavePayload>({
    mutationFn: (data) =>
      leaveService.verifyLeave(data.id, { status: data.status }).then(res => res.data as ApiResponse<Leave>),
    onSuccess: () => {
      toast.success("Status pengajuan izin berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    }
  });
};
