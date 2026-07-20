import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAttendanceReportQuery = (filters: Record<string, unknown>, page = 1, perPage = 15, enabled = true) => {
  return useQuery({
    queryKey: ["attendanceReport", filters, page, perPage],
    queryFn: async () => {
      const res = await api.get("/v1/school/reports/attendances", {
        params: { ...filters, page, per_page: perPage }
      });
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0 };
      return { data, meta };
    },
    enabled
  });
};

export const useDailyReportReportQuery = (filters: Record<string, unknown>, page = 1, perPage = 15, enabled = true) => {
  return useQuery({
    queryKey: ["dailyReportReport", filters, page, perPage],
    queryFn: async () => {
      const res = await api.get("/v1/school/reports/daily-reports", {
        params: { ...filters, page, per_page: perPage }
      });
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0 };
      return { data, meta };
    },
    enabled
  });
};
