import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { SchoolCertificate, QueryParams } from "@/types";

export function useSchoolCertificatesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<SchoolCertificate>(
    queryKeys.schoolCertificates(params),
    () => certificateService.getSchoolCertificates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useSchoolCertificateDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<SchoolCertificate | null>({
    queryKey: queryKeys.schoolCertificateDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await certificateService.getSchoolCertificateById(targetId);
      return res.data?.data || null;
    },
    enabled: Boolean(targetId),
  });
}
