import { certificatesService } from "@/services/company/certificatesService";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";

import { CompanyCertificate, QueryParams } from "@/types";

export function useCompanyCertificatesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyCertificate>(
    queryKeys.companyCertificates(params),
    () => certificatesService.getCompanyCertificates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyCertificateDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<CompanyCertificate | null>({
    queryKey: queryKeys.companyCertificateDetail(id || 0),
    queryFn: async (): Promise<CompanyCertificate | null> => {
      if (!id) return null;
      const res = await certificatesService.getCompanyCertificateById(id);
      const resObj = res.data as unknown as ({ data?: CompanyCertificate } & CompanyCertificate);
      return resObj?.data ?? (resObj?.id ? resObj : null);
    },
    enabled: Boolean(id) && enabled,
  });
}
