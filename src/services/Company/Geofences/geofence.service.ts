import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Geofence, GeofenceFilters, GeofencePayload, UpdateGeofencePayload } from '@/types/Company/Geofences/geofence';

export const GeofenceService = {
  getGeofences: async (params?: GeofenceFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Geofence>>>('v1/company/geofences', { params });
    return response.data;
  },

  getGeofenceById: async (id: number) => {
    const response = await api.get<ApiResponse<Geofence>>(`v1/company/geofences/${id}`);
    return response.data;
  },

  createGeofence: async (payload: GeofencePayload) => {
    const response = await api.post<ApiResponse<Geofence>>('v1/company/geofences', payload);
    return response.data;
  },

  updateGeofence: async (id: number, payload: UpdateGeofencePayload) => {
    const response = await api.put<ApiResponse<Geofence>>(`v1/company/geofences/${id}`, payload);
    return response.data;
  },

  deleteGeofence: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/geofences/${id}`);
    return response.data;
  },
};
