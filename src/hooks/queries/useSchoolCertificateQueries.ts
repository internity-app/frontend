import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";

export function useSchoolCertificatesQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.schoolCertificates(params),
    queryFn: async () => {
      const res = await certificateService.getSchoolCertificates(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
