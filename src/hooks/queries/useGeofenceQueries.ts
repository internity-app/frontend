import { useQuery } from "@tanstack/react-query";
import { companyService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, Geofence } from "@/types";

export function useGeofencesQuery(params?: QueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.geofences(params),
    queryFn: async () => {
      const res = await companyService.getGeofences(params);
      return {
        data: res.data?.data || ([] as Geofence[]),
        meta: res.data?.meta,
      };
    },
    enabled,
  });
}

export function useGeofenceDetailQuery(id: number | string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.geofenceDetail(id),
    queryFn: async () => {
      const res = await companyService.getGeofenceById(id);
      return res.data || null;
    },
    enabled: !!id && enabled,
  });
}
