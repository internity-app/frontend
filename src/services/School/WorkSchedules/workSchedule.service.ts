import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  SchoolWorkSchedule,
  SchoolWorkScheduleFilters,
  SchoolWorkSchedulePayload,
  UpdateSchoolWorkSchedulePayload,
} from '@/types/School/WorkSchedules/workSchedule';

export const SchoolWorkScheduleService = {
  getWorkSchedules: async (params?: SchoolWorkScheduleFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SchoolWorkSchedule>>>('v1/school/work-schedules', { params });
    return response.data;
  },

  getWorkScheduleById: async (id: number) => {
    const response = await api.get<ApiResponse<SchoolWorkSchedule>>(`v1/school/work-schedules/${id}`);
    return response.data;
  },

  createWorkSchedule: async (payload: SchoolWorkSchedulePayload) => {
    const response = await api.post<ApiResponse<SchoolWorkSchedule>>('v1/school/work-schedules', payload);
    return response.data;
  },

  updateWorkSchedule: async (id: number, payload: UpdateSchoolWorkSchedulePayload) => {
    const response = await api.put<ApiResponse<SchoolWorkSchedule>>(`v1/school/work-schedules/${id}`, payload);
    return response.data;
  },

  deleteWorkSchedule: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/work-schedules/${id}`);
    return response.data;
  },
};
