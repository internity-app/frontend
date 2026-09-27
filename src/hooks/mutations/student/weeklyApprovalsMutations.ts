import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { WeeklyApproval } from "@/types";
import { WeeklyValidationFormData } from "@/schemas";
import { AxiosError, AxiosResponse } from "axios";
import { ApiErrorResponse } from "@/types";
import { weeklyApprovalsService } from "@/services/student/weeklyApprovalsService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useSignWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<WeeklyApproval>, AxiosError<ApiErrorResponse>, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> | FormData }>({
    mutationFn: async ({ id, data }) => {
      return await weeklyApprovalsService.signWeeklyApproval(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovalDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.validateWeekly() });
      toast.success("Jurnal mingguan berhasil ditandatangani");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
