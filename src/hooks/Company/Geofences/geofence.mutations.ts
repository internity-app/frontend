import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { GeofenceService } from '@/services/Company/Geofences/geofence.service';
import type { GeofencePayload, UpdateGeofencePayload } from '@/types/Company/Geofences/geofence';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateGeofenceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GeofencePayload) => GeofenceService.createGeofence(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-geofences'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateGeofenceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateGeofencePayload }) =>
      GeofenceService.updateGeofence(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-geofences'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteGeofenceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => GeofenceService.deleteGeofence(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-geofences'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
