import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Major, CreateMajorPayload, UpdateMajorPayload } from '@/types/School/Majors/major';

export const MajorService = {
  async getMajors(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Major>>>('v1/school/majors', { params });
    return response.data;
  },

  async getMajorById(id: number) {
    const response = await api.get<ApiResponse<Major>>(`v1/school/majors/${id}`);
    return response.data;
  },

  async createMajor(payload: CreateMajorPayload) {
    const response = await api.post<ApiResponse<Major>>('v1/school/majors', payload);
    return response.data;
  },

  async updateMajor(id: number, payload: UpdateMajorPayload) {
    const response = await api.put<ApiResponse<void>>(`v1/school/majors/${id}`, payload);
    return response.data;
  },

  async deleteMajor(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/majors/${id}`);
    return response.data;
  }
};
