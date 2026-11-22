import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { SchoolClass, CreateSchoolClassPayload, UpdateSchoolClassPayload } from '@/types/School/Classes/schoolClass';

export const SchoolClassService = {
  async getClasses(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<SchoolClass>>>('v1/school/classes', { params });
    return response.data;
  },

  async getClassById(id: number) {
    const response = await api.get<ApiResponse<SchoolClass>>(`v1/school/classes/${id}`);
    return response.data;
  },

  async createClass(payload: CreateSchoolClassPayload) {
    const response = await api.post<ApiResponse<SchoolClass>>('v1/school/classes', payload);
    return response.data;
  },

  async updateClass(id: number, payload: UpdateSchoolClassPayload) {
    const response = await api.put<ApiResponse<void>>(`v1/school/classes/${id}`, payload);
    return response.data;
  },

  async deleteClass(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/classes/${id}`);
    return response.data;
  }
};
