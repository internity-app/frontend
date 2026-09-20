import { useMutation, useQueryClient } from "@tanstack/react-query";
import { geofencesService } from "@/services/company/geofencesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, Geofence } from "@/types";
import { GeofenceInput } from "@/schemas/company/companySchema";

export function useCreateGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, GeofenceInput>({
    mutationFn: (data: GeofenceInput) => geofencesService.createGeofence(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
    },
  });
}

export function useUpdateGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GeofenceInput> }>({
    mutationFn: ({ id, payload }) => geofencesService.updateGeofence(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.geofenceDetail(variables.id) });
    },
  });
}

export function useDeleteGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => geofencesService.deleteGeofence(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
    },
  });
}
