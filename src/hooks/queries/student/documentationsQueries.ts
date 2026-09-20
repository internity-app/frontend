import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { documentationsService } from "@/services/student/documentationsService";
import { queryKeys } from "@/constants/queryKeys";
import { Documentation, QueryParams } from "@/types";

export function useStudentDocumentationsQuery(
  params?: QueryParams,
  options?: Omit<
    import("@tanstack/react-query").UseQueryOptions<import("@/types").PaginatedResponse<Documentation>, Error, import("@/types").PaginatedResponse<Documentation>, import("@tanstack/react-query").QueryKey>,
    "queryKey" | "queryFn"
  >
) {
  return usePaginatedQuery<Documentation>(
    queryKeys.documentations(params),
    () => documentationsService.getPaginatedDocumentations(params),
    { placeholderData: (previousData) => previousData, ...options }
  );
}

export function useDocumentationDetailQuery(id: number | string | null) {
  return useQuery<Documentation | null>({
    queryKey: queryKeys.documentationDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await documentationsService.getDocumentationById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}


