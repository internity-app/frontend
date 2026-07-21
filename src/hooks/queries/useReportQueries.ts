import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAttendanceReportQuery = (filters: Record<string, unknown>, page = 1, perPage = 15, enabled = true) => {
  return useQuery({
    queryKey: ["attendanceReport", filters, page, perPage],
    queryFn: async () => {
      const res = await api.get("/v1/school/reports/attendances", {
        params: { ...filters, page, per_page: perPage }
      });
      const resObj = res.data?.data || res.data || {};
      const data = Array.isArray(resObj) 
        ? resObj 
        : (Array.isArray(resObj.data) ? resObj.data : []);

      const meta = {
        current_page: resObj.current_page || resObj.meta?.current_page || 1,
        last_page: resObj.last_page || resObj.meta?.last_page || 1,
        total: typeof resObj.total === "number" ? resObj.total : (resObj.meta?.total || data.length || 0),
        per_page: resObj.per_page || resObj.meta?.per_page || perPage
      };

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
      const resObj = res.data?.data || res.data || {};
      const data = Array.isArray(resObj) 
        ? resObj 
        : (Array.isArray(resObj.data) ? resObj.data : []);

      const meta = {
        current_page: resObj.current_page || resObj.meta?.current_page || 1,
        last_page: resObj.last_page || resObj.meta?.last_page || 1,
        total: typeof resObj.total === "number" ? resObj.total : (resObj.meta?.total || data.length || 0),
        per_page: resObj.per_page || resObj.meta?.per_page || perPage
      };

      return { data, meta };
    },
    enabled
  });
};
