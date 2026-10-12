import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { ImportBatch } from '@/types/School/Imports/importBatch';
import type { Company, CreateCompanyPayload, UpdateCompanyPayload, ConnectPartnerPayload, ImportCompanyPayload } from '@/types/School/Companies/company';

export const CompanyService = {
  async getCompanies(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Company>>>('v1/school/companies', { params });
    return response.data;
  },

  async getCompanyById(id: number) {
    const response = await api.get<ApiResponse<Company>>(`v1/school/companies/${id}`);
    return response.data;
  },

  async createCompany(payload: CreateCompanyPayload) {
    const response = await api.post<ApiResponse<Company>>('v1/school/companies', payload);
    return response.data;
  },

  async updateCompany(id: number, payload: UpdateCompanyPayload) {
    const response = await api.put<ApiResponse<Company>>(`v1/school/companies/${id}`, payload);
    return response.data;
  },

  async deleteCompany(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/companies/${id}`);
    return response.data;
  },

  async searchDirectory(q: string, limit?: number) {
    const response = await api.get<ApiResponse<Company[]>>('v1/school/companies/search-directory', { params: { q, limit } });
    return response.data;
  },

  async connectPartner(id: number, payload: ConnectPartnerPayload) {
    const response = await api.post<ApiResponse<Company>>(`v1/school/companies/${id}/connect-partner`, payload);
    return response.data;
  },

  async severPic(id: number) {
    const response = await api.post<ApiResponse<void>>(`v1/school/companies/${id}/sever-pic`);
    return response.data;
  },

  async downloadImportTemplate(): Promise<DownloadedFile> {
    try {
      const response = await api.get<Blob>('v1/school/companies/import-template', { responseType: 'blob' });
      return toDownloadedFile(response, 'Template_Import_Perusahaan.xlsx');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  async importCompany(payload: ImportCompanyPayload) {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('school_id', String(payload.school_id));
    formData.append('duplicate_strategy', payload.duplicate_strategy);
    const response = await api.post<ApiResponse<ImportBatch>>('v1/school/companies/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

};
