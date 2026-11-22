import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  WorkSchedule,
  WorkScheduleFilters,
  WorkSchedulePayload,
  UpdateWorkSchedulePayload,
} from '@/types/Company/WorkSchedules/workSchedule';

export const WorkScheduleService = {
  getWorkSchedules: async (params?: WorkScheduleFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<WorkSchedule>>>('v1/company/work-schedules', { params });
    return response.data;
  },

  getWorkScheduleById: async (id: number) => {
    const response = await api.get<ApiResponse<WorkSchedule>>(`v1/company/work-schedules/${id}`);
    return response.data;
  },

  createWorkSchedule: async (payload: WorkSchedulePayload) => {
    const response = await api.post<ApiResponse<WorkSchedule>>('v1/company/work-schedules', payload);
    return response.data;
  },

  updateWorkSchedule: async (id: number, payload: UpdateWorkSchedulePayload) => {
    const response = await api.put<ApiResponse<WorkSchedule>>(`v1/company/work-schedules/${id}`, payload);
    return response.data;
  },

  deleteWorkSchedule: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/work-schedules/${id}`);
    return response.data;
  },
};
