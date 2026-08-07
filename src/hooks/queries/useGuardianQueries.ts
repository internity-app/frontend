import { useQuery } from "@tanstack/react-query";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Guardian, Student, PaginatedMeta, QueryParams } from "@/types";

export function useGuardiansQuery(params?: QueryParams) {
  return useQuery<{ data: Guardian[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.guardians(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await guardianService.getGuardians(params);
      const resData = res.data as unknown as {
        data: Guardian[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const guardians = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? guardians.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: guardians,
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

export function useGuardianDetailQuery(id: number | string | null) {
  return useQuery<Guardian | null>({
    queryKey: queryKeys.guardianDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await guardianService.getGuardianById(id);
      const resData = res.data as unknown as { data: Guardian } | Guardian;
      if (resData && typeof resData === "object" && "data" in resData) {
        return (resData as { data: Guardian }).data;
      }
      return (resData as Guardian) || null;
    },
    enabled: Boolean(id),
  });
}

export function useGuardianStudentsQuery(id: number | string | null) {
  return useQuery<Student[]>({
    queryKey: ["guardian-students", id],
    queryFn: async () => {
      if (!id) return [];
      const res = await guardianService.getGuardianStudents(id);
      const resData = res.data as unknown as { data: Student[] } | Student[];
      if (Array.isArray(resData)) return resData;
      return resData.data || [];
    },
    enabled: Boolean(id),
  });
}
