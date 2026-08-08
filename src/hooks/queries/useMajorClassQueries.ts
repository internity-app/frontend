import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Major, ClassModel, User, SchoolSupervisor } from "@/types";

export function useMajorsQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Major>(
    queryKeys.majors(params),
    () => academicService.getMajors(params),
    { enabled, placeholderData: (previousData) => previousData }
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

export function useClassesQuery(params?: Record<string, unknown>) {
  return usePaginatedQuery<ClassModel>(
    queryKeys.classes(params),
    () => academicService.getClasses(params),
    { placeholderData: (previousData) => previousData }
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

export function useSupervisorsQuery() {
  return useQuery<SchoolSupervisor[]>({
    queryKey: queryKeys.supervisors(),
    queryFn: async () => {
      const res = await academicService.getSupervisors();
      return res.data?.data || res.data || [];
    },
  });
}
