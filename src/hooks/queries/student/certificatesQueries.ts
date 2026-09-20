import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { certificatesService } from "@/services/student/certificatesService";
import { queryKeys } from "@/constants/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { SchoolCertificate, QueryParams, ApiErrorResponse } from "@/types";

export function useStudentCertificatesQuery(params?: QueryParams) {
  return usePaginatedQuery<SchoolCertificate>(
    queryKeys.studentCertificates(params),
    () => certificatesService.getStudentCertificates(params),
  );
}

export function useStudentCertificateDetailQuery(
  id: number | string | null,
  enabled: boolean = true,
) {
  return useQuery<SchoolCertificate | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.studentCertificateDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await certificatesService.getStudentCertificateDetail(id);
      return (res.data as unknown as SchoolCertificate) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

