import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await feedbackService.createSchoolFeedback(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner feedback sekolah berhasil dibuat");
      queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await feedbackService.updateSchoolFeedback(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kuesioner feedback sekolah berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.feedbackDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await feedbackService.deleteSchoolFeedback(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kuesioner feedback sekolah berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
