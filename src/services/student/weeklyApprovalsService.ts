import { api } from "@/lib/api";
import { WeeklyApproval, PaginatedResponse, QueryParams } from "@/types";
import { WeeklyValidationFormData } from "@/schemas";

export const weeklyApprovalsService = {
  getWeeklyApprovals: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<WeeklyApproval>>("/v1/student/weekly-approvals", { params });
  },

  getWeeklyApprovalById: async (id: number | string) => {
    return await api.get<WeeklyApproval>(`/v1/student/weekly-approvals/${id}`, {
      headers: { "X-Show-Toast-On-Error": "true" },
    });
  },

  signWeeklyApproval: async (id: number | string, data: FormData | WeeklyValidationFormData | Partial<WeeklyValidationFormData>) => {
    const isFormData = data instanceof FormData;
    return await api.post<WeeklyApproval>(`/v1/student/weekly-approvals/${id}/sign`, data, isFormData ? {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    } : {});
  },
};
