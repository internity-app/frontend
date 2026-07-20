import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useFollowUpsQuery = (page: number, perPage: number, filters: { internship_placement_id?: number; category?: string; status?: string; search?: string } = {}) => {
  return useQuery({
    queryKey: ["followUps", page, perPage, filters],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage, ...filters };
      const res = await api.get("/v1/school/follow-ups", { params });
      return {
        data: res.data?.data || res.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    }
  });
};
