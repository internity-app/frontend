import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAnnouncementsQuery = (page: number, type: string, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["announcements", type, search, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (type) params.type = type;
      if (search.trim()) params.search = search.trim();
      
      const res = await api.get("/v1/school/announcements", { params });
      
      // Handle standard Laravel response or api format
      const responseData = res.data?.data || res.data || {};
      const data = Array.isArray(responseData) ? responseData : (responseData.data || []);
      const meta = res.data?.meta || responseData.meta || {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || 15
      };

      return {
        data,
        pagination: meta
      };
    },
    enabled
  });
};

export const useAnnouncementDetailQuery = (id: number | string, enabled = true) => {
  return useQuery({
    queryKey: ["announcementDetail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/school/announcements/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};
