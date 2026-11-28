import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile, ImportFileFormat } from '@/types/api';
import type { DuplicateStrategy } from '@/types/School/Companies/company';
import type { ImportBatch } from '@/types/School/Imports/importBatch';
import type { Supervisor, SupervisorFilters, SupervisorPayload, UpdateSupervisorPayload } from '@/types/School/Supervisors/supervisor';

export const SupervisorService = {
  getSupervisors: async (params?: SupervisorFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Supervisor>>>('v1/school/supervisors', { params });
    return response.data;
  },

  getSupervisorById: async (id: number) => {
    const response = await api.get<ApiResponse<Supervisor>>(`v1/school/supervisors/${id}`);
    return response.data;
  },

  createSupervisor: async (payload: SupervisorPayload) => {
    const response = await api.post<ApiResponse<Supervisor>>('v1/school/supervisors', payload);
    return response.data;
  },

  updateSupervisor: async (id: number, payload: UpdateSupervisorPayload) => {
    const response = await api.put<ApiResponse<Supervisor>>(`v1/school/supervisors/${id}`, payload);
    return response.data;
  },

  deleteSupervisor: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/supervisors/${id}`);
    return response.data;
  },

  downloadImportTemplate: async (format: ImportFileFormat): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/supervisors/import-template', { params: { format }, responseType: 'blob' });
      return toDownloadedFile(response, `Template_Import_Pengguna_Sekolah.${format}`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  importSupervisors: async (file: File, duplicateStrategy: DuplicateStrategy, initialPassword: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('duplicate_strategy', duplicateStrategy);
    formData.append('initial_password', initialPassword);
    const response = await api.post<ApiResponse<ImportBatch>>('v1/school/supervisors/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};
