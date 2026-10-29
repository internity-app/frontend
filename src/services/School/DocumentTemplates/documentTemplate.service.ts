import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  DocumentTemplate,
  DocumentTemplateFilters,
  DocumentTemplateMedia,
  DocumentTemplatePayload
} from '@/types/School/DocumentTemplates/documentTemplate';

const BASE_URL = 'v1/school/document-templates';

/** Dipakai hanya saat ada berkas kop; tanpa berkas, payload dikirim sebagai JSON. */
const toFormData = (payload: DocumentTemplatePayload) => {
  const formData = new FormData();
  formData.append('type', payload.type);
  formData.append('title', payload.title);
  formData.append('description', payload.description ?? '');
  formData.append('content', payload.content);
  if (payload.is_active !== undefined) formData.append('is_active', payload.is_active ? '1' : '0');
  (payload.available_variables ?? []).forEach((variable, index) => formData.append(`available_variables[${index}]`, variable));
  if (payload.header_file) formData.append('header_file', payload.header_file);
  return formData;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const DocumentTemplateService = {
  getTemplates: async (filters: DocumentTemplateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<DocumentTemplate>>>(BASE_URL, { params: filters });
    return response.data;
  },

  getTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<DocumentTemplate>>(`${BASE_URL}/${id}`);
    return response.data;
  },

  createTemplate: async (payload: DocumentTemplatePayload) => {
    if (payload.header_file) {
      const response = await api.post<ApiResponse<DocumentTemplate>>(BASE_URL, toFormData(payload), MULTIPART);
      return response.data;
    }
    const response = await api.post<ApiResponse<DocumentTemplate>>(BASE_URL, payload);
    return response.data;
  },

  /** Dengan berkas memakai POST dan `_method=PUT`, karena PHP tidak membaca multipart pada PUT. */
  updateTemplate: async (id: number, payload: Partial<DocumentTemplatePayload>) => {
    if (payload.header_file) {
      const formData = toFormData(payload as DocumentTemplatePayload);
      formData.append('_method', 'PUT');
      const response = await api.post<ApiResponse<DocumentTemplate>>(`${BASE_URL}/${id}`, formData, MULTIPART);
      return response.data;
    }
    const response = await api.put<ApiResponse<DocumentTemplate>>(`${BASE_URL}/${id}`, payload);
    return response.data;
  },

  uploadMedia: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<ApiResponse<DocumentTemplateMedia>>(`${BASE_URL}/media`, formData, MULTIPART);
    return response.data;
  },

  deleteTemplate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`${BASE_URL}/${id}`);
    return response.data;
  }
};
