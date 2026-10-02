import { useMutation, useQueryClient } from "@tanstack/react-query";
import { geofencesService } from "@/services/company/geofencesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, Geofence } from "@/types";
import { GeofenceInput } from "@/schemas/company/companySchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, GeofenceInput>({
    mutationFn: (data: GeofenceInput) => geofencesService.createCompanyGeofence(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      toast.success("Area pantauan berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Geofence>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<GeofenceInput> }>({
    mutationFn: ({ id, payload }) => geofencesService.updateCompanyGeofence(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      queryClient.invalidateQueries({ queryKey: queryKeys.geofenceDetail(variables.id) });
      toast.success("Area pantauan berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyGeofenceMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => geofencesService.deleteCompanyGeofence(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.geofences() });
      toast.success("Area pantauan berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
