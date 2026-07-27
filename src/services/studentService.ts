import { api } from "@/lib/api";

export const studentService = {
  getDailyReports: async (params?: Record<string, any>) => {
    return await api.get("/v1/student/daily-reports", { params });
  },

  getAttendances: async (params?: Record<string, any>) => {
    return await api.get("/v1/student/attendance", { params });
  },

  signWeeklyApproval: async (id: number | string, data: FormData | Record<string, any>) => {
    const isFormData = data instanceof FormData;
    return await api.post(`/v1/student/weekly-approvals/${id}/sign`, data, isFormData ? {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    } : {});
  },
};
