import { AxiosResponse } from 'axios';
import { ApiErrorResponse, DailyReport } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { DailyReportFormData, JournalValidationFormData } from "@/schemas/student/journalSchema";
import { dailyReportsService } from "@/services/student/dailyReportsService";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => dailyReportsService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Jurnal berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateDailyReportMutation(id: number | string) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => dailyReportsService.updateDailyReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(id) });
      toast.success("Jurnal berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => dailyReportsService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Jurnal berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; data: JournalValidationFormData }>({
    mutationFn: async ({ id, data }) => {
      return await dailyReportsService.validateDailyReport(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
      }
      toast.success("Jurnal berhasil divalidasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
