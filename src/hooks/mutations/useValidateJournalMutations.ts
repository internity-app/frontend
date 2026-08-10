import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService, studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { id: number | string; data: Record<string, unknown> }>({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
      return await journalService.validateDailyReport(id, data);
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

  return useMutation<unknown, Error, { id: number | string; data: Record<string, unknown> }>({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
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

  return useMutation<unknown, Error, { id: number | string; data: Record<string, unknown> | FormData }>({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> | FormData }) => {
      return await studentService.signWeeklyApproval(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.weeklyApprovals() });
    },
  });
}
