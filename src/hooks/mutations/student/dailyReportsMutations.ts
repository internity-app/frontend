import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dailyReportsService } from "@/services/student/dailyReportsService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, DailyReport } from "@/types";
import { JournalValidationFormData, DailyReportFormData } from "@/schemas";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data: DailyReportFormData) => dailyReportsService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Jurnal berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateDailyReportMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; payload: DailyReportFormData }>({
    mutationFn: ({ id, payload }) => dailyReportsService.updateDailyReport(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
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
    mutationFn: (id: number | string) => dailyReportsService.deleteDailyReport(id),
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
  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; payload: JournalValidationFormData }>({
    mutationFn: ({ id, payload }) => dailyReportsService.validateDailyReport(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
      toast.success("Jurnal berhasil divalidasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
