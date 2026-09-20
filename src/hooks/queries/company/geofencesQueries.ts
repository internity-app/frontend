import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { geofencesService } from "@/services/company/geofencesService";
import { queryKeys } from "@/constants/queryKeys";
import { Geofence, QueryParams } from "@/types";

export function useGeofencesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<Geofence>(
    queryKeys.geofences(params),
    () => geofencesService.getGeofences(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useGeofenceDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<Geofence | null>({
    queryKey: queryKeys.geofenceDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await geofencesService.getGeofenceById(id);
      return (res.data as unknown as Geofence) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

