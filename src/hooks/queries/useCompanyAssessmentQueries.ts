import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

export const useCompanyAssessmentTemplatesQuery = (
  page: number,
  perPage: number,
  search: string,
  companyId?: number | string,
  enabled = true
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_ASSESSMENT_TEMPLATES, search, companyId, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/assessment-templates", { params });
      return {
        data: res.data?.data || res.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const useCompanyAssessmentTemplateDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_ASSESSMENT_TEMPLATE_DETAIL, id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/company/assessment-templates/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};

export const useCompanyAssessmentsQuery = (
  filters: { internship_placement_id?: number; search?: string; per_page?: number },
  enabled = true
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_ASSESSMENTS, filters],
    queryFn: async () => {
      const res = await api.get("/v1/company/assessments", { params: filters });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
