import { useQuery } from "@tanstack/react-query";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, PaginatedMeta, QueryParams } from "@/types";

export function useStudentsQuery(params?: QueryParams) {
  return useQuery<{ data: Student[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.students(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await studentService.getStudents(params);
      const resData = res.data as unknown as {
        data: Student[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const students = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? students.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: students,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useStudentDetailQuery(id: number | string | null) {
  return useQuery<Student | null>({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await studentService.getStudentById(id);
      const resData = res.data as unknown as { data: Student } | Student;
      if (resData && typeof resData === "object" && "data" in resData) {
        return (resData as { data: Student }).data;
      }
      return (resData as Student) || null;
    },
    enabled: Boolean(id),
  });
}
