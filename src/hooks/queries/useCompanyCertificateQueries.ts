import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { CompanyCertificate, QueryParams } from "@/types";

export function useCompanyCertificatesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<CompanyCertificate>(
    queryKeys.companyCertificates(params),
    () => certificateService.getCompanyCertificates(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyCertificateDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<CompanyCertificate | null>({
    queryKey: queryKeys.companyCertificateDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await certificateService.getCompanyCertificateById(id);
      return res.data?.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

