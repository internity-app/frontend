import axios from 'axios';
import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ExportBatch, ExportBatchFilters, ImportBatch } from '@/types/System/BackgroundJobs/job';

export const JobTrackingService = {
  async getExports(filters?: ExportBatchFilters): Promise<ApiResponse<ApiPaginationResponse<ExportBatch>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ExportBatch>>>('/v1/system/exports', { params: filters });
    return response.data;
  },

  async getExportStatus(id: number | string): Promise<ApiResponse<ExportBatch>> {
    const response = await api.get<ApiResponse<ExportBatch>>(`/v1/system/exports/${id}`);
    return response.data;
  },

  async downloadExport(id: number | string): Promise<DownloadedFile> {
    try {
      const response = await api.get<Blob>(`/v1/system/exports/${id}/download`, { responseType: 'blob' });
      return toDownloadedFile(response, `export-${id}.xlsx`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  async getImportStatus(id: number | string): Promise<ApiResponse<ImportBatch>> {
    try {
      const response = await api.get<ApiResponse<ImportBatch>>(`/v1/system/imports/${id}`);
      return response.data;
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 403) throw error;
      const response = await api.get<ApiResponse<ImportBatch>>(`/v1/school/imports/${id}`);
      return response.data;
    }
  }
};
