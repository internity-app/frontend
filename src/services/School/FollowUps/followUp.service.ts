import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { FollowUp, FollowUpFilters, FollowUpPayload, FollowUpUpdatePayload, FollowUpFilterOptions } from '@/types/School/FollowUps/followUp';

export const FollowUpService = {
  // ponytail: FollowUpController::index membungkus paginator dengan successResponse(Resource::collection(...)),
  // jadi `data` hanya array item tanpa meta/links. Upgrade: backend kirim ->response()->getData(true).
  getFollowUps: async (params?: FollowUpFilters) => {
    const response = await api.get<ApiResponse<FollowUp[]>>('v1/school/follow-ups', { params });
    return response.data;
  },

  getFollowUpById: async (id: number) => {
    const response = await api.get<ApiResponse<FollowUp>>(`v1/school/follow-ups/${id}`);
    return response.data;
  },

  createFollowUp: async (payload: FollowUpPayload) => {
    const response = await api.post<ApiResponse<FollowUp>>('v1/school/follow-ups', payload);
    return response.data;
  },

  updateFollowUp: async (id: number, payload: FollowUpUpdatePayload) => {
    const response = await api.put<ApiResponse<FollowUp>>(`v1/school/follow-ups/${id}`, payload);
    return response.data;
  },

  deleteFollowUp: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/follow-ups/${id}`);
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<FollowUpFilterOptions>>('v1/school/follow-ups/filter-options');
    return response.data;
  }
};
