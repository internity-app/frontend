import { api } from "@/lib/api";
import { ImportBatch, PaginatedResponse, QueryParams } from "@/types";

export const importsTrackingService = {
  getImportBatches: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<ImportBatch>>("/v1/school/imports", { params });
  },
  getImportBatchDetail: async (id: number | string, params?: QueryParams) => {
    return await api.get<ImportBatch>(`/v1/school/imports/${id}`, { params });
  }
};
