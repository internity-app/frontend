import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService } from "@/services/journalService";
import { queryKeys } from "@/constants/queryKeys";
import { DailyReport, QueryParams } from "@/types";
import { DailyReportFormData } from "@/schemas/journalSchema";
import { AxiosError, AxiosResponse } from "axios";
import { ApiErrorResponse, ApiResponse } from "@/types";
import { handleAsyncExport } from "@/lib/export";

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

  return useMutation<AxiosResponse<ApiResponse<void>>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => journalService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useExportJournalReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, QueryParams>({
    mutationFn: async (params) => {
      await handleAsyncExport({
        triggerExport: () => journalService.exportJournalReport(params),
      });
    },
  });
}
