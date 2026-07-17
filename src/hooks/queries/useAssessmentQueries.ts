import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAssessmentTemplatesQuery = (page: number, perPage: number, search: string, majorId: string, enabled = true) => {
  return useQuery({
    queryKey: ["assessmentTemplates", search, majorId, perPage, page],
    queryFn: async () => {
      const params: any = { page, per_page: perPage };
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
      const item = list.find((t: any) => t.id === id);
      return item || null;
    },
    enabled: enabled && !!id
  });
};
