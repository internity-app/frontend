import { api } from "@/lib/api";
import { ImportBatchItem } from "@/types";

export const importsService = {
  getImportStatus: async (id: number | string, params?: { school_id?: string | number }) => {
    return await api.get<ImportBatchItem>(`/v1/school/imports/${id}`, { params });
  },
};
