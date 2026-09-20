import { certificatesService } from "@/services/school/certificatesService";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { QueryParams, SchoolCertificate } from "@/types";

export function useSchoolCertificatesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<SchoolCertificate>(
    queryKeys.schoolCertificates(params),
    () => certificatesService.getSchoolCertificates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useSchoolCertificateDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<SchoolCertificate | null>({
    queryKey: queryKeys.schoolCertificateDetail(targetId),
    queryFn: async (): Promise<SchoolCertificate | null> => {
      if (!targetId) return null;
      const res = await certificatesService.getSchoolCertificateById(targetId);
      const resObj = res.data as unknown as ({ data?: SchoolCertificate } & SchoolCertificate);
      return resObj?.data ?? (resObj?.id ? resObj : null);
    },
    enabled: Boolean(targetId),
  });
}

