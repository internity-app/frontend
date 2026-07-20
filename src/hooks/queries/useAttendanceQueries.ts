import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

export const useAttendancesQuery = (filters: Record<string, unknown>, page = 1, perPage = 15, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.ATTENDANCES, filters, page, perPage],
    queryFn: async () => {
      const params: Record<string, unknown> = { ...filters, page, per_page: perPage };
      const res = await api.get("/v1/student/attendance", { params });
      
      // Handle standard paginated structure
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0, per_page: perPage };
      return { data, meta };
    },
    enabled
  });
};
