import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Guardian, Student, QueryParams } from "@/types";

export function useGuardiansQuery(params?: QueryParams) {
  return usePaginatedQuery<Guardian>(
    queryKeys.guardians(params as Record<string, unknown>),
    () => guardianService.getGuardians(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useGuardianDetailQuery(id: number | string | null) {
  return useQuery<Guardian | null>({
    queryKey: queryKeys.guardianDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await guardianService.getGuardianById(id);
      return res.data?.data || res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useGuardianStudentsQuery(id: number | string | null) {
  return useQuery<Student[]>({
    queryKey: queryKeys.guardianStudents(id || 0),
    queryFn: async () => {
      if (!id) return [];
      const res = await guardianService.getGuardianStudents(id);
      return res.data?.data || res.data || [];
    },
    enabled: Boolean(id),
  });
}
