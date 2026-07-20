import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAssessmentTemplatesQuery = (page: number, perPage: number, search: string, majorId: string, enabled = true) => {
  return useQuery({
    queryKey: ["assessmentTemplates", search, majorId, perPage, page],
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
        data: res.data?.data || [],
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

export const useAssessmentTemplateDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["assessmentTemplateDetail", id],
    queryFn: async () => {
      const res = await api.get("/v1/school/assessment-templates", {
        params: { per_page: 1000 }
      });
      const list = res.data?.data || res.data || [];
      const item = list.find((t: { id: number | string }) => t.id === id);
      return item || null;
    },
    enabled: enabled && !!id
  });
};

export const useAssessmentsQuery = (filters: { internship_placement_id?: number; assessment_source?: string; search?: string; per_page?: number }, enabled = true) => {
  return useQuery({
    queryKey: ["assessments", filters],
    queryFn: async () => {
      const res = await api.get("/v1/school/assessments", { params: filters });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useAssessmentDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["assessmentDetail", id],
    queryFn: async () => {
      const res = await api.get(`/v1/school/assessments/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};

export const useAssessmentRecapQuery = (placementId: number, enabled = true) => {
  return useQuery({
    queryKey: ["assessmentRecap", placementId],
    queryFn: async () => {
      const res = await api.get(`/v1/school/placements/${placementId}/assessments/recap`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!placementId
  });
};

export const useGradeRulesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["gradeRules"],
    queryFn: async () => {
      const res = await api.get("/v1/school/grade-rules");
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
