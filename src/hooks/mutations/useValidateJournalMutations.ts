import { useMutation, useQueryClient } from "@tanstack/react-query";
import { journalService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
      return await journalService.validateDailyReport(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["validate"] });
      queryClient.invalidateQueries({ queryKey: ["daily-reports"] });
      toast.success("Verifikasi jurnal harian berhasil disimpan.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useValidateWeeklyApprovalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, unknown> }) => {
      return await journalService.validateWeeklyApproval(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["validate"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-approvals"] });
      toast.success("Verifikasi jurnal mingguan berhasil disimpan.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
