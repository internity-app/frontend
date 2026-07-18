import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useSubmitAssessmentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      internship_placement_id: number;
      scores: Array<{
        template_item_id: number;
        score: number;
        notes?: string;
      }>;
      notes?: string;
    }) => {
      const res = await api.post("/v1/school/assessments", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentRecap"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};
