import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useQuestionnairesQuery = (page: number, perPage: number, search: string, targetRole: string, enabled = true) => {
  return useQuery({
    queryKey: ["questionnaires", search, targetRole, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (targetRole) {
        params.target_role = targetRole;
      }
      const res = await api.get("/v1/school/questionnaires", { params });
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

export const useQuestionnaireDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["questionnaireDetail", id],
    queryFn: async () => {
      const res = await api.get("/v1/school/questionnaires", {
        params: { per_page: 1000 }
      });
      const list = res.data?.data || res.data || [];
      const item = list.find((q: { id: number | string }) => q.id === id);
      return item || null;
    },
    enabled: enabled && !!id
  });
};
