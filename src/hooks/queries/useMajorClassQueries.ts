import { useQuery } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Major, ClassModel, PaginatedMeta, User } from "@/types";

export function useMajorsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery<{ data: Major[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.majors(params),
    queryFn: async () => {
      const res = await academicService.getMajors(params);
      const resData = res.data as unknown as {
        data: Major[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const majorsList = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? majorsList.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: majorsList,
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
    enabled,
    placeholderData: (previousData) => previousData,
  });
}

export function useMajorDetailQuery(id: number | string | null) {
  return useQuery<Major | null>({
    queryKey: queryKeys.majorDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getMajorById(id);
      return (res.data || null) as Major | null;
    },
    enabled: Boolean(id),
  });
}

export function useClassesQuery(params?: Record<string, unknown>) {
  return useQuery<{ data: ClassModel[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.classes(params),
    queryFn: async () => {
      const res = await academicService.getClasses(params);
      const resData = res.data as unknown as {
        data: ClassModel[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const classesList = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? classesList.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: classesList,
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

export function useClassDetailQuery(id: number | string | null) {
  return useQuery<ClassModel | null>({
    queryKey: queryKeys.classDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getClassById(id);
      return (res.data || null) as ClassModel | null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery() {
  return useQuery<User[]>({
    queryKey: queryKeys.supervisors(),
    queryFn: async () => {
      const res = await academicService.getSupervisors();
      const resData = res.data as unknown as { data: User[] } | User[];
      if (Array.isArray(resData)) return resData;
      return resData.data || [];
    },
  });
}
