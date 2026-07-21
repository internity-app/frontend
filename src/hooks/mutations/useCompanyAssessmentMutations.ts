import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCreateCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      company_id?: number | null;
      items: Array<{ aspect: string; weight: number }>;
    }) => {
      const res = await api.post("/v1/company/assessment-templates", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyAssessmentTemplates"] });
    }
  });
};

export const useUpdateCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload
    }: {
      id: number;
      payload: {
        name: string;
        company_id?: number | null;
        items: Array<{ id?: number; aspect: string; weight: number }>;
      };
    }) => {
      const res = await api.put(`/v1/company/assessment-templates/${id}`, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["companyAssessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["companyAssessmentTemplateDetail", variables.id] });
    }
  });
};

export const useDeleteCompanyAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/company/assessment-templates/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyAssessmentTemplates"] });
    }
  });
};

export const useSubmitCompanyAssessmentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      internship_placement_id: number;
      company_assessment_template_id: number;
      scores: Array<{
        company_assessment_template_item_id: number;
        score: number;
      }>;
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
