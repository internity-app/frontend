import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { DashboardParams } from '@/types/Dashboard/Overview/common';
import type { DashboardResponseData } from '@/types/Dashboard/Overview/dashboard';

export const OverviewService = {
  async getDashboard(params: DashboardParams = {}): Promise<ApiResponse<DashboardResponseData>> {
    const response = await api.get<ApiResponse<DashboardResponseData>>('v1/dashboard', { params });
    return response.data;
  },
};
