import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useSubmitCompanyAssessmentMutation = () => {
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
      const res = await api.post("/v1/company/assessments", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyAssessments"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};
