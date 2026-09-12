import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Major, ClassModel, SchoolSupervisor, QueryParams } from "@/types";

export function useMajorsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Major>(
    queryKeys.majors(params),
    () => academicService.getMajors(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useMajorDetailQuery(id: number | string | null) {
  return useQuery<Major | null>({
    queryKey: queryKeys.majorDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getMajorById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useClassesQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<ClassModel>(
    queryKeys.classes(params),
    () => academicService.getClasses(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useClassDetailQuery(id: number | string | null) {
  return useQuery<ClassModel | null>({
    queryKey: queryKeys.classDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getClassById(id);
      return res.data || null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery(params?: QueryParams) {
  return useQuery<SchoolSupervisor[]>({
    queryKey: queryKeys.supervisors(params),
    queryFn: async () => {
      const res = await academicService.getSupervisors(params);
      return res.data?.data || [];
    },
  });
}
