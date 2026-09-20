import { api } from "@/lib/api";
import { Geofence, PaginatedResponse, QueryParams } from "@/types";
import { GeofenceInput } from "@/schemas/company/companySchema";

export const geofencesService = {
  getGeofences: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Geofence>>("/v1/company/geofences", { params });
  },
  getGeofenceById: async (id: number | string) => {
    return await api.get<Geofence>(`/v1/company/geofences/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },
  createGeofence: async (data: GeofenceInput) => {
    return await api.post<Geofence>("/v1/company/geofences", data);
  },
  updateGeofence: async (id: number | string, data: Partial<GeofenceInput>) => {
    return await api.put<Geofence>(`/v1/company/geofences/${id}`, data);
  },
  deleteGeofence: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/geofences/${id}`);
  }
};
