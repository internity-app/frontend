import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AppFeedback,
  AppFeedbackFilters,
  StoreAppFeedbackPayload,
} from '@/types/AppFeedbacks/appFeedback';

export const UserAppFeedbackService = {
  async getUserFeedbacks(filters?: AppFeedbackFilters): Promise<ApiResponse<ApiPaginationResponse<AppFeedback>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AppFeedback>>>('/v1/app-feedbacks', { params: filters });
    return response.data;
  },

  async getUserFeedbackDetail(id: number | string): Promise<ApiResponse<AppFeedback>> {
    const response = await api.get<ApiResponse<AppFeedback>>(`/v1/app-feedbacks/${id}`);
    return response.data;
  },

  // Multipart karena backend menerima lampiran `screenshot`; field teks tetap dikirim seperti biasa
  async createAppFeedback(payload: StoreAppFeedbackPayload): Promise<ApiResponse<AppFeedback>> {
    const { screenshot, ...fields } = payload;
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== null) formData.append(key, String(value));
    }
    if (screenshot) formData.append('screenshot', screenshot);

    const response = await api.post<ApiResponse<AppFeedback>>('/v1/app-feedbacks', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
