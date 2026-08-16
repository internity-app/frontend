import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companyService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Geofence, GeofencePayload, ApiErrorResponse } from "@/types";
import { toast } from "@/lib/toast";
import { AxiosError } from "axios";

export function useCreateGeofenceMutation() {
  const queryClient = useQueryClient();
  
  return useMutation<Geofence, AxiosError<ApiErrorResponse>, GeofencePayload>({
    mutationFn: async (payload) => {
      const res = await companyService.createGeofence(payload);
      return res.data as Geofence;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      toast.success("Area presensi (Geofence) berhasil ditambahkan.");
    },
  });
}

export function useUpdateGeofenceMutation() {
  const queryClient = useQueryClient();

  return useMutation<Geofence, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GeofencePayload> }>({
    mutationFn: async ({ id, payload }) => {
      const res = await companyService.updateGeofence(id, payload);
      return res.data as Geofence;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.geofenceDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      toast.success("Area presensi (Geofence) berhasil diperbarui.");
    },
  });
}

export function useDeleteGeofenceMutation() {
  const queryClient = useQueryClient();

  return useMutation<void, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      await companyService.deleteGeofence(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      toast.success("Area presensi (Geofence) berhasil dihapus.");
    },
  });
}
