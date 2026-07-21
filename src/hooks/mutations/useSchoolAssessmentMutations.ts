import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCreateSchoolAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      major_id?: number | null;
      items: Array<{ aspect: string; weight: number }>;
    }) => {
      const res = await api.post("/v1/school/assessment-templates", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolAssessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplates"] });
    }
  });
};

export const useUpdateSchoolAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload
    }: {
      id: number;
      payload: {
        name: string;
        major_id?: number | null;
        items: Array<{ id?: number; aspect: string; weight: number }>;
      };
    }) => {
      const res = await api.put(`/v1/school/assessment-templates/${id}`, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["schoolAssessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["schoolAssessmentTemplateDetail", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplateDetail", variables.id] });
    }
  });
};

export const useDeleteSchoolAssessmentTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/school/assessment-templates/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolAssessmentTemplates"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentTemplates"] });
    }
  });
};

export const useSubmitSchoolAssessmentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      internship_placement_id: number;
      school_assessment_template_id: number;
      scores: Array<{
        school_assessment_template_item_id: number;
        score: number;
      }>;
    }) => {
      const res = await api.post("/v1/school/assessments", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolAssessments"] });
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      queryClient.invalidateQueries({ queryKey: ["schoolAssessmentRecap"] });
      queryClient.invalidateQueries({ queryKey: ["assessmentRecap"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};
