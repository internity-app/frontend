import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { Certificate } from "@/types";
export function useCompanyCertificatesQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Certificate>(
    queryKeys.companyCertificates(params),
    () => certificateService.getCompanyCertificates(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
