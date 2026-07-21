import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

export const useSchoolAssessmentTemplatesQuery = (
  page: number, 
  perPage: number, 
  search: string, 
  majorId: string, 
  enabled = true
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SCHOOL_ASSESSMENT_TEMPLATES, search, majorId, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (majorId) {
        params.major_id = majorId;
      }
      const res = await api.get("/v1/school/assessment-templates", { params });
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

export const useSchoolAssessmentTemplateDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SCHOOL_ASSESSMENT_TEMPLATE_DETAIL, id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/school/assessment-templates/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};

export const useSchoolAssessmentsQuery = (
  filters: { internship_placement_id?: number; search?: string; per_page?: number }, 
  enabled = true
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SCHOOL_ASSESSMENTS, filters],
    queryFn: async () => {
      const res = await api.get("/v1/school/assessments", { params: filters });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useSchoolAssessmentRecapQuery = (placementId: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SCHOOL_ASSESSMENT_RECAP, placementId],
    queryFn: async () => {
      if (!placementId) return null;
      const res = await api.get(`/v1/school/placements/${placementId}/assessments/recap`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!placementId
  });
};
