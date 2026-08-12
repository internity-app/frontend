import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { toast } from "@/lib/toast";
import { ApiError, ApiResponse } from "@/types";

interface VerifyLeavePayload {
  id: number | string;
  status: "Approved" | "Rejected";
}

export const useVerifyLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<unknown>, ApiError, VerifyLeavePayload>({
    mutationFn: (data) =>
      leaveService.verifyLeave(data.id, { status: data.status }).then(res => res.data),
    onSuccess: () => {
      toast.success("Status pengajuan izin berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves() });
    }
  });
};
