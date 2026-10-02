import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { geofencesService } from "@/services/company/geofencesService";
import { queryKeys } from "@/constants/queryKeys";
import { Geofence, QueryParams } from "@/types";

export function useCompanyGeofencesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<Geofence>(
    queryKeys.geofences(params),
    () => geofencesService.getCompanyGeofences(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyGeofenceDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<Geofence | null>({
    queryKey: queryKeys.geofenceDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await geofencesService.getCompanyGeofenceById(id);
      return res.data;
    },
    enabled: Boolean(id) && enabled,
  });
}

