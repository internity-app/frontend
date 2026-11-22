import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AppFeedback,
  AppFeedbackFilters,
  UpdateAppFeedbackStatusPayload,
} from '@/types/Platform/AppFeedbacks/appFeedback';

export const AppFeedbackService = {
  async getAppFeedbacks(filters?: AppFeedbackFilters): Promise<ApiResponse<ApiPaginationResponse<AppFeedback>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AppFeedback>>>('/v1/platform/app-feedbacks', { params: filters });
    return response.data;
  },

  async getAppFeedbackDetail(id: number | string): Promise<ApiResponse<AppFeedback>> {
    const response = await api.get<ApiResponse<AppFeedback>>(`/v1/platform/app-feedbacks/${id}`);
    return response.data;
  },

  async updateStatus(id: number | string, payload: UpdateAppFeedbackStatusPayload): Promise<ApiResponse<AppFeedback>> {
    const response = await api.patch<ApiResponse<AppFeedback>>(`/v1/platform/app-feedbacks/${id}/status`, payload);
    return response.data;
  },
};
