import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { LoginHistory, LoginHistoryFilters } from '@/types/System/LoginHistories/loginHistory';

export const LoginHistoryService = {
  async getLoginHistories(filters?: LoginHistoryFilters): Promise<ApiResponse<ApiPaginationResponse<LoginHistory>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<LoginHistory>>>('/v1/system/login-histories', { params: filters });
    return response.data;
  },

  async getLoginHistoryDetail(id: number | string): Promise<ApiResponse<LoginHistory>> {
    const response = await api.get<ApiResponse<LoginHistory>>(`/v1/system/login-histories/${id}`);
    return response.data;
  }
};
