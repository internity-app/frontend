import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";
import { CompanyQuestionnaire, CompanyQuestionnaireResponse } from "@/types";

export const useCompanyQuestionnairesQuery = (
  page: number,
  perPage: number,
  search: string,
  companyId?: number | string,
  enabled = true
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRES, search, companyId, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/questionnaires", { params });
      return {
        data: (res.data?.data || res.data || []) as CompanyQuestionnaire[],
        pagination: {
          current_page: res.data?.current_page || res.data?.meta?.current_page || 1,
          last_page: res.data?.last_page || res.data?.meta?.last_page || 1,
          total: res.data?.total || res.data?.meta?.total || 0,
          per_page: res.data?.per_page || res.data?.meta?.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const useCompanyQuestionnaireDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRE_DETAIL, id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/company/questionnaires/${id}`);
      return (res.data?.data || res.data || null) as CompanyQuestionnaire | null;
    },
    enabled: enabled && !!id
  });
};

export const useCompanyQuestionnaireResponsesQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_QUESTIONNAIRE_RESPONSES, id],
    queryFn: async () => {
      if (!id) return [];
      const res = await api.get(`/v1/company/questionnaires/${id}/responses`);
      return (res.data?.data || res.data || []) as CompanyQuestionnaireResponse[];
    },
    enabled: enabled && !!id
  });
};
