import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService, studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiResponse, ApiErrorResponse, DailyReport, WeeklyApproval } from "@/types";
import { AxiosError } from "axios";
import { JournalValidationFormData, WeeklyValidationFormData } from "@/schemas";

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; data: JournalValidationFormData }>({
    mutationFn: async ({ id, data }) => {
      const res = await journalService.validateDailyReport(id, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Verifikasi jurnal harian berhasil disimpan.");
    },
  });
}

export function useValidateWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> }>({
    mutationFn: async ({ id, data }) => {
      return await journalService.validateWeeklyApproval(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
      toast.success("Verifikasi jurnal mingguan berhasil disimpan.");
    },
  });
}

export function useSignWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<WeeklyApproval>, AxiosError<ApiErrorResponse>, { id: number | string; data: WeeklyValidationFormData | Partial<WeeklyValidationFormData> | FormData }>({
    mutationFn: async ({ id, data }) => {
      const res = await studentService.signWeeklyApproval(id, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
    },
  });
}
