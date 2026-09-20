import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { guardiansService, studentsService } from "@/services";
import { QueryParams, Student } from "@/types";

export function useGuardianStudentsQuery(id: number | string | null) {
  return useQuery<Student[]>({
    queryKey: queryKeys.guardianStudents(id || 0),
    queryFn: async () => {
      if (!id) return [];
      const res = await guardiansService.getGuardianStudents(id);
      return res.data?.data || [];
    },
    enabled: Boolean(id),
  });
}

export function useStudentsQuery(
  params?: QueryParams,
  options?: Omit<import("@tanstack/react-query").UseQueryOptions<import("@/types").PaginatedResponse<Student>>, "queryKey" | "queryFn">,
) {
  return usePaginatedQuery<Student>(
    queryKeys.students(params),
    () => studentsService.getStudents(params),
    { placeholderData: (previousData) => previousData, ...options },
  );
}

export function useStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await studentsService.getStudentById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}



