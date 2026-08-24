import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { certificateService } from "@/services/certificateService";
import { queryKeys } from "@/constants/queryKeys";
import { SchoolCertificate, QueryParams } from "@/types";
import { useQuery } from "@tanstack/react-query";

export function useStudentCertificatesQuery(params?: QueryParams) {
  return usePaginatedQuery<SchoolCertificate>(
    queryKeys.studentCertificates(params as QueryParams),
    () => certificateService.getStudentCertificates(params),
  );
}

export function useStudentCertificateDetailQuery(
  id: number | string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.studentCertificateDetail(id),
    queryFn: async () => {
      const res = await certificateService.getStudentCertificateDetail(id);
      return res.data.data || null;
    },
    enabled: !!id && enabled,
  });
}

