import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ExternalMouPayload, Mou, MouFilters, MouPayload, RejectMouPayload } from '@/types/School/Mous/mou';

const buildMouFormData = (payload: MouPayload) => {
  const formData = new FormData();
  formData.append('company_id', String(payload.company_id));
  formData.append('mou_number', payload.mou_number);
  formData.append('title', payload.title);
  formData.append('starts_at', payload.starts_at);
  formData.append('ends_at', payload.ends_at);
  if (payload.mou_file) formData.append('mou_file', payload.mou_file);
  return formData;
};

export const MouService = {
  getMous: async (filters: MouFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Mou>>>('v1/school/mous', { params: filters });
    return response.data;
  },

  getMouById: async (id: number) => {
    const response = await api.get<ApiResponse<Mou>>(`v1/school/mous/${id}`);
    return response.data;
  },

  createMou: async (payload: MouPayload) => {
    const response = await api.post<ApiResponse<Mou>>('v1/school/mous', buildMouFormData(payload), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateMou: async (id: number, payload: MouPayload) => {
    const formData = buildMouFormData(payload);
    formData.append('_method', 'PUT');
    const response = await api.post<ApiResponse<Mou>>(`v1/school/mous/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  submitMou: async (id: number) => {
    const response = await api.post<ApiResponse<Mou>>(`v1/school/mous/${id}/submit`);
    return response.data;
  },

  approveMou: async (id: number) => {
    const response = await api.post<ApiResponse<Mou>>(`v1/school/mous/${id}/approve`);
    return response.data;
  },

  rejectMou: async (id: number, payload: RejectMouPayload) => {
    const response = await api.post<ApiResponse<Mou>>(`v1/school/mous/${id}/reject`, payload);
    return response.data;
  },

  uploadExternalMou: async (payload: ExternalMouPayload) => {
    const formData = new FormData();
    formData.append('company_id', String(payload.company_id));
    formData.append('mou_number', payload.mou_number);
    formData.append('title', payload.title);
    formData.append('starts_at', payload.starts_at);
    formData.append('ends_at', payload.ends_at);
    formData.append('mou_file', payload.mou_file);
    if (payload.notes) formData.append('notes', payload.notes);
    const response = await api.post<ApiResponse<Mou>>('v1/school/mous/upload-external', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
