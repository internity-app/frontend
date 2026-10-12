import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  Documentation,
  DocumentationFilters,
  DocumentationPayload,
  UpdateDocumentationPayload,
} from '@/types/Student/Documentations/documentation';

const toFormData = (payload: UpdateDocumentationPayload) => {
  const formData = new FormData();
  const { attachment_file, ...fields } = payload;

  // undefined dilewati (tidak diubah); null dikirim sebagai string kosong agar backend mengosongkan nilai lama
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    formData.append(key, value === null ? '' : String(value));
  }
  if (attachment_file) formData.append('attachment_file', attachment_file);
  return formData;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const StudentDocumentationService = {
  // DocumentationController::index -> paginator dibungkus ->response()->getData(true)
  getDocumentations: async (params?: DocumentationFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Documentation>>>('v1/student/documentations', { params });
    return response.data;
  },

  getDocumentationById: async (id: number) => {
    const response = await api.get<ApiResponse<Documentation>>(`v1/student/documentations/${id}`);
    return response.data;
  },

  createDocumentation: async (payload: DocumentationPayload) => {
    const response = await api.post<ApiResponse<Documentation>>('v1/student/documentations', toFormData(payload), MULTIPART);
    return response.data;
  },

  // Backend menyediakan rute multipart khusus: POST documentations/{id}
  updateDocumentation: async (id: number, payload: UpdateDocumentationPayload) => {
    const response = await api.post<ApiResponse<Documentation>>(`v1/student/documentations/${id}`, toFormData(payload), MULTIPART);
    return response.data;
  },

  deleteDocumentation: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/student/documentations/${id}`);
    return response.data;
  },
};
