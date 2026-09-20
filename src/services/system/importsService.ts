import { api } from "@/lib/api";
import { ImportBatchItem } from "@/types";

export const importsService = {
  getImportStatus: async (id: number | string) => {
    return await api.get<ImportBatchItem>(`/v1/system/imports/${id}`);
  },
};
