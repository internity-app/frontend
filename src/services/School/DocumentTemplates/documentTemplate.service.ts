import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  DocumentTemplate,
  DocumentTemplateFilters,
  DocumentTemplatePayload
} from '@/types/School/DocumentTemplates/documentTemplate';

export const DocumentTemplateService = {
  getTemplates: async (filters: DocumentTemplateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<DocumentTemplate>>>('v1/school/document-templates', { params: filters });
    return response.data;
  },

  getTemplateById: async (id: number) => {
    const response = await api.get<ApiResponse<DocumentTemplate>>(`v1/school/document-templates/${id}`);
    return response.data;
  },

  createTemplate: async (payload: DocumentTemplatePayload) => {
    const response = await api.post<ApiResponse<DocumentTemplate>>('v1/school/document-templates', payload);
    return response.data;
  },

  updateTemplate: async (id: number, payload: Partial<DocumentTemplatePayload>) => {
    const response = await api.put<ApiResponse<DocumentTemplate>>(`v1/school/document-templates/${id}`, payload);
    return response.data;
  },

  deleteTemplate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/document-templates/${id}`);
    return response.data;
  }
};
