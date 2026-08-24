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
