import { api } from "@/lib/api";
import { ExportResponse } from "@/types";

export const exportsService = {
  getExportStatus: async (id: number | string) => {
    return await api.get<ExportResponse>(`/v1/system/exports/${id}`);
  },

  downloadExport: async (downloadStreamUrl: string) => {
    return await api.get<Blob>(downloadStreamUrl, { responseType: "blob" });
  },
};
