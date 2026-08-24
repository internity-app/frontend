import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService } from "@/services/journalService";
import { queryKeys } from "@/constants/queryKeys";
import { DailyReport } from "@/types";
import { DailyReportFormData } from "@/schemas/journalSchema";
import { AxiosError, AxiosResponse } from "axios";
import { ApiErrorResponse } from "@/types";

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: DailyReport }>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => journalService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useUpdateDailyReportMutation(id: number) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: DailyReport }>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => journalService.updateDailyReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(id) });
    },
  });
}

export function useDeleteDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: null }>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: (id) => journalService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}
