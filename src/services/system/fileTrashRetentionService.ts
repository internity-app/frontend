import { api } from "@/lib/api";
import { TrashedFile, PaginatedResponse, QueryParams } from "@/types";

export const fileTrashRetentionService = {
  getTrashedFiles: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<TrashedFile>>("/v1/system/trash/files", { params });
  },

  restoreTrashedFile: async (id: number | string) => {
    return await api.post<TrashedFile>(`/v1/system/trash/files/${id}/restore`);
  },

  forceDeleteTrashedFile: async (id: number | string) => {
    return await api.delete<void>(`/v1/system/trash/files/${id}/force`);
  },
};
