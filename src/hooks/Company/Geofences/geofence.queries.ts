import { useQuery } from '@tanstack/vue-query';
import { GeofenceService } from '@/services/Company/Geofences/geofence.service';
import type { GeofenceFilters } from '@/types/Company/Geofences/geofence';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useGeofencesQuery = (filters: Ref<GeofenceFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-geofences', filters],
    queryFn: () => GeofenceService.getGeofences(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useGeofenceDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-geofences', 'detail', id],
    queryFn: () => GeofenceService.getGeofenceById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
