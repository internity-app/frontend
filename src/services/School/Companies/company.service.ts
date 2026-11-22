import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile, ImportFileFormat } from '@/types/api';
import type { ImportBatch } from '@/types/School/Imports/importBatch';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type { Company, CompanyExportParams, CreateCompanyPayload, UpdateCompanyPayload, ConnectPartnerPayload, ImportCompanyPayload } from '@/types/School/Companies/company';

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
    if (!payload.mou_file) {
      const response = await api.post<ApiResponse<Company>>('v1/school/companies', payload);
      return response.data;
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === null || value === undefined) return;
      if (Array.isArray(value)) value.forEach((item) => formData.append(`${key}[]`, String(item)));
      else if (typeof value === 'boolean') formData.append(key, value ? '1' : '0');
      else if (value instanceof File) formData.append(key, value);
      else formData.append(key, String(value));
    });
    const response = await api.post<ApiResponse<Company>>('v1/school/companies', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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

  async severAdmin(id: number) {
    const response = await api.post<ApiResponse<void>>(`v1/school/companies/${id}/sever-admin`);
    return response.data;
  },

  async exportCompanies(params: CompanyExportParams) {
    const response = await api.post<ApiResponse<ExportBatch>>('v1/school/reports/companies/export', params);
    return response.data;
  },

  async downloadImportTemplate(format: ImportFileFormat): Promise<DownloadedFile> {
    try {
      const response = await api.get<Blob>('v1/school/companies/import-template', { params: { format }, responseType: 'blob' });
      return toDownloadedFile(response, `Template_Import_Perusahaan.${format}`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  async importCompany(payload: ImportCompanyPayload) {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('duplicate_strategy', payload.duplicate_strategy);
    const response = await api.post<ApiResponse<ImportBatch>>('v1/school/companies/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

};
