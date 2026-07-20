import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useWeeklyApprovalsQuery = (filters: Record<string, unknown>, page = 1, perPage = 15, enabled = true) => {
  return useQuery({
    queryKey: ["weeklyApprovals", filters, page, perPage],
    queryFn: async () => {
      const res = await api.get("/v1/student/weekly-approvals", {
        params: { ...filters, page, per_page: perPage }
      });
      // Extract paginated wrapper correctly
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0 };
      return { data, meta };
    },
    enabled
  });
};

export const useWeeklyApprovalDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["weeklyApprovalDetail", id],
    queryFn: async () => {
      const res = await api.get(`/v1/student/weekly-approvals/${id}`);
      return res.data?.data || res.data;
    },
    enabled: enabled && !!id
  });
};
