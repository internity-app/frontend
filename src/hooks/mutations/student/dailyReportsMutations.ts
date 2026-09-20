import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dailyReportsService } from "@/services/student/dailyReportsService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, DailyReport } from "@/types";
import { JournalValidationFormData, DailyReportFormData } from "@/schemas";

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data: DailyReportFormData) => dailyReportsService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useUpdateDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; payload: DailyReportFormData }>({
    mutationFn: ({ id, payload }) => dailyReportsService.updateDailyReport(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
    },
  });
}

export function useDeleteDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => dailyReportsService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; payload: JournalValidationFormData }>({
    mutationFn: ({ id, payload }) => dailyReportsService.validateDailyReport(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
    },
  });
}
