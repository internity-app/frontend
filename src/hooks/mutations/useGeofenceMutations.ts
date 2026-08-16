import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companyService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Geofence, GeofencePayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateGeofenceMutation() {
  const queryClient = useQueryClient();
  
  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, GeofencePayload>({
    mutationFn: async (payload) => {
      return await companyService.createGeofence(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useUpdateGeofenceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GeofencePayload> }>({
    mutationFn: async ({ id, payload }) => {
      return await companyService.updateGeofence(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.geofenceDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useDeleteGeofenceMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await companyService.deleteGeofence(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}
