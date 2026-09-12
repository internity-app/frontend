import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService, monitoringService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { DailyReport, QueryParams, WeeklyApproval } from "@/types";
import { DailyReportFormData, JournalValidationFormData, WeeklyValidationFormData } from "@/schemas";
import { AxiosError, AxiosResponse } from "axios";
import { ApiErrorResponse } from "@/types";
import { handleAsyncExport } from "@/lib/export";

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => journalService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useUpdateDailyReportMutation(id: number | string) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => journalService.updateDailyReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(id) });
    },
  });
}

export function useDeleteDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => journalService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
    },
  });
}

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; data: JournalValidationFormData }>({
    mutationFn: async ({ id, data }) => {
      return await journalService.validateDailyReport(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
      }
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

export function useSignWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: WeeklyApproval }>, AxiosError<ApiErrorResponse>, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> | FormData }>({
    mutationFn: async ({ id, data }) => {
      return await monitoringService.signWeeklyApproval(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovalDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.validateWeekly() });
    },
  });
}
