import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService, monitoringService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { ApiResponse, ApiErrorResponse, DailyReport, WeeklyApproval } from "@/types";
import { AxiosResponse, AxiosError } from "axios";
import { JournalValidationFormData, WeeklyValidationFormData } from "@/schemas";

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<DailyReport>>, AxiosError<ApiErrorResponse>, { id: number | string; data: JournalValidationFormData }>({
    mutationFn: async ({ id, data }) => {
      return await journalService.validateDailyReport(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useValidateWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> }>({
    mutationFn: async ({ id, data }) => {
      return await journalService.validateWeeklyApproval(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
    },
  });
}

export function useSignWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<WeeklyApproval>>, AxiosError<ApiErrorResponse>, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> | FormData }>({
    mutationFn: async ({ id, data }) => {
      return await monitoringService.signWeeklyApproval(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
    },
  });
}
