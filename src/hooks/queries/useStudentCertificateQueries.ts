import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { certificateService } from "@/services/certificateService";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolCertificate, QueryParams } from "@/types";

export function useStudentCertificatesQuery(params?: QueryParams) {
  return usePaginatedQuery<SchoolCertificate>(
    queryKeys.studentCertificates(params),
    () => certificateService.getStudentCertificates(params),
  );
}

