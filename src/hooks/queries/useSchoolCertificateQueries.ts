import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { certificateService } from "@/services";
import { Certificate } from "@/types";
export function useSchoolCertificatesQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Certificate>(
    queryKeys.schoolCertificates(params),
    () => certificateService.getSchoolCertificates(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
