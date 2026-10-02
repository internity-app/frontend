import { api } from "@/lib/api";
import { Geofence, PaginatedResponse, QueryParams } from "@/types";
import { GeofenceInput } from "@/schemas/company/companySchema";

export const geofencesService = {
  getCompanyGeofences: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Geofence>>("/v1/company/geofences", { params });
  },
  getCompanyGeofenceById: async (id: number | string) => {
    return await api.get<Geofence>(`/v1/company/geofences/${id}`);
  },
  createCompanyGeofence: async (data: GeofenceInput) => {
    return await api.post<Geofence>("/v1/company/geofences", data);
  },
  updateCompanyGeofence: async (id: number | string, data: Partial<GeofenceInput>) => {
    return await api.put<Geofence>(`/v1/company/geofences/${id}`, data);
  },
  deleteCompanyGeofence: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/geofences/${id}`);
  }
};
