import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  AcademicYear,
  CreateAcademicYearPayload,
  UpdateAcademicYearPayload,
  InternshipPeriod,
  CreateInternshipPeriodPayload,
  UpdateInternshipPeriodPayload
} from '@/types/School/Academic/academic';

export const AcademicService = {
  // Academic Years
  async getAcademicYears(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<AcademicYear>>>('v1/school/academic-years', { params });
    return response.data;
  },

  async getAcademicYearById(id: number) {
    const response = await api.get<ApiResponse<AcademicYear>>(`v1/school/academic-years/${id}`);
    return response.data;
  },

  async createAcademicYear(payload: CreateAcademicYearPayload) {
    const response = await api.post<ApiResponse<AcademicYear>>('v1/school/academic-years', payload);
    return response.data;
  },

  async updateAcademicYear(id: number, payload: UpdateAcademicYearPayload) {
    const response = await api.put<ApiResponse<void>>(`v1/school/academic-years/${id}`, payload);
    return response.data;
  },

  async deleteAcademicYear(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/academic-years/${id}`);
    return response.data;
  },

  // Internship Periods
  async getInternshipPeriods(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<InternshipPeriod>>>('v1/school/internship-periods', { params });
    return response.data;
  },

  async getInternshipPeriodById(id: number) {
    const response = await api.get<ApiResponse<InternshipPeriod>>(`v1/school/internship-periods/${id}`);
    return response.data;
  },

  async createInternshipPeriod(payload: CreateInternshipPeriodPayload) {
    const response = await api.post<ApiResponse<InternshipPeriod>>('v1/school/internship-periods', payload);
    return response.data;
  },

  async updateInternshipPeriod(id: number, payload: UpdateInternshipPeriodPayload) {
    const response = await api.put<ApiResponse<void>>(`v1/school/internship-periods/${id}`, payload);
    return response.data;
  },

  async deleteInternshipPeriod(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/internship-periods/${id}`);
    return response.data;
  }
};
