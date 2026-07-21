import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

interface QuestionnairePayload {
  company_id?: number;
  title: string;
  is_active?: boolean;
  questions?: {
    question_text: string;
    type: "Options" | "Essay" | "Scale";
    options?: string[];
    is_required?: boolean;
  }[];
}

export const useCreateCompanyQuestionnaireMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: QuestionnairePayload) => {
      const res = await api.post("/v1/company/questionnaires", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRES] });
    }
  });
};

export const useUpdateCompanyQuestionnaireMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: QuestionnairePayload }) => {
      const res = await api.put(`/v1/company/questionnaires/${id}`, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRES] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRE_DETAIL, variables.id] });
    }
  });
};

export const useDeleteCompanyQuestionnaireMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/company/questionnaires/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRES] });
    }
  });
};
