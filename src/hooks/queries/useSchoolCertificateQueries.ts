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
