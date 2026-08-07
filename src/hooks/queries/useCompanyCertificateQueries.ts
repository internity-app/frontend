import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";

export function useCompanyCertificatesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companyCertificates(params),
    queryFn: async () => {
      const res = await certificateService.getCompanyCertificates(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
