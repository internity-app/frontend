import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { ExportBatch, ImportBatch } from '@/types/System/BackgroundJobs/job';

export const JobTrackingService = {
  async getExportStatus(id: number | string): Promise<ApiResponse<ExportBatch>> {
    const response = await api.get<ApiResponse<ExportBatch>>(`/v1/system/exports/${id}`);
    return response.data;
  },

  async getImportStatus(id: number | string): Promise<ApiResponse<ImportBatch>> {
    const response = await api.get<ApiResponse<ImportBatch>>(`/v1/system/imports/${id}`);
    return response.data;
  }
};
