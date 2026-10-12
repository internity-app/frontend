import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { DashboardParams, DashboardResponseData } from '@/types/Dashboard/Dashboard';

export const DashboardService = {
  /**
   * Ambil data dashboard sesuai peran akun. `role_type` hanya dihormati backend jika akun memiliki peran tersebut.
   */
  async getDashboard(params: DashboardParams = {}): Promise<ApiResponse<DashboardResponseData>> {
    const response = await api.get<ApiResponse<DashboardResponseData>>('v1/dashboard', { params });
    return response.data;
  },
};
