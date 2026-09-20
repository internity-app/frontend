import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, SchoolSupervisor } from "@/types";

export const schoolSupervisorsService = {
  getSupervisors: async (params?: QueryParams) => {
    return await api.get<{ data: SchoolSupervisor[]; meta?: PaginatedMeta }>("/v1/school/supervisors", { params });
  },

};
