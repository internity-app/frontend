import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { classesService } from "@/services";
import { ClassModel, QueryParams } from "@/types";

export function useClassesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<ClassModel>(
    queryKeys.classes(params),
    () => classesService.getClasses(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useClassDetailQuery(id: number | string | null) {
  return useQuery<ClassModel | null>({
    queryKey: queryKeys.classDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await classesService.getClassById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}



