import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useVerifyDailyReportMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { report_status: string; feedback?: string } }) => {
      const res = await api.post(`/v1/student/daily-reports/${id}/verify`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dailyReports"] });
      queryClient.invalidateQueries({ queryKey: ["dailyReportReport"] });
    }
  });
};
