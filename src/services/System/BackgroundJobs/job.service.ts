import api from '@/plugins/axios';
import type { ApiResponse, DownloadedFile } from '@/types/api';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ExportBatch, ImportBatch } from '@/types/System/BackgroundJobs/job';

export const JobTrackingService = {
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
    const response = await api.get<ApiResponse<ImportBatch>>(`/v1/system/imports/${id}`);
    return response.data;
  }
};
