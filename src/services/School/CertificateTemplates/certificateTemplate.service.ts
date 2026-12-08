import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  CertificateTemplate,
  CertificateTemplateFilters,
  CertificateTemplateOption,
  CertificateTemplatePayload
} from '@/types/School/CertificateTemplates/certificateTemplate';

const BASE_URL = 'v1/school/certificate-templates';

const toFormData = (payload: CertificateTemplatePayload) => {
  const formData = new FormData();
  formData.append('title', payload.title);
  formData.append('description', payload.description ?? '');
  formData.append('canvas_width', String(payload.canvas_width));
  formData.append('canvas_height', String(payload.canvas_height));
  formData.append('paper_size', payload.paper_size);
  formData.append('orientation', payload.orientation);
  if (payload.is_active !== undefined) formData.append('is_active', payload.is_active ? '1' : '0');
  if (payload.background_file) formData.append('background_file', payload.background_file);
  payload.layout_elements.forEach((element, index) => {
    Object.entries(element).forEach(([key, value]) => {
      if (key === 'image_preview' || value === null || value === undefined || value === '') return;
      formData.append(`layout_elements[${index}][${key}]`, value instanceof File ? value : String(value));
    });
  });
  return formData;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const CertificateTemplateService = {
  getTemplates: async (filters: CertificateTemplateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CertificateTemplate>>>(BASE_URL, { params: filters });
    return response.data;
  },

  getTemplateOptions: async () => {
    const response = await api.get<ApiResponse<CertificateTemplateOption[]>>(`${BASE_URL}/options`);
    return response.data;
  },

  getTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<CertificateTemplate>>(`${BASE_URL}/${id}`);
    return response.data;
  },

  createTemplate: async (payload: CertificateTemplatePayload) => {
    const response = await api.post<ApiResponse<CertificateTemplate>>(BASE_URL, toFormData(payload), MULTIPART);
    return response.data;
  },

  updateTemplate: async (id: number, payload: CertificateTemplatePayload) => {
    const response = await api.post<ApiResponse<CertificateTemplate>>(`${BASE_URL}/${id}`, toFormData(payload), MULTIPART);
    return response.data;
  },

  deleteTemplate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`${BASE_URL}/${id}`);
    return response.data;
  },

  activateTemplate: async (id: number) => {
    const response = await api.post<ApiResponse<CertificateTemplate>>(`${BASE_URL}/${id}/activate`);
    return response.data;
  },

  duplicateTemplate: async (id: number) => {
    const response = await api.post<ApiResponse<CertificateTemplate>>(`${BASE_URL}/${id}/duplicate`);
    return response.data;
  }
};
