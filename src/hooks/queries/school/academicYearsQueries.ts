import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { academicYearsService } from "@/services";
import { AcademicYear, QueryParams } from "@/types";

export function useAcademicYearsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AcademicYear>(
    queryKeys.academicYears(params),
    () => academicYearsService.getAcademicYears(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAcademicYearDetailQuery(id: number | string | null) {
  return useQuery<AcademicYear | null>({
    queryKey: queryKeys.academicYearDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicYearsService.getAcademicYearById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}



