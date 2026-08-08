import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, QueryParams } from "@/types";

export function useStudentsQuery(params?: QueryParams) {
  return usePaginatedQuery<Student>(
    queryKeys.students(params as Record<string, unknown>),
    () => studentService.getStudents(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await studentService.getStudentById(id);
      return res.data?.data || res.data || null;
    },
    enabled: Boolean(id),
  });
}
