import { useQuery } from "@tanstack/react-query";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Category, PaginatedMeta, QueryParams } from "@/types";

export function useCategoriesQuery(params?: QueryParams) {
  return useQuery<{ data: Category[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.categories(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await categoryService.getCategories(params);
      const resData = res.data as unknown as {
        data: Category[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const categories = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? categories.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: categories,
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

export function useCategoryDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<Category | null>({
    queryKey: queryKeys.categoryDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await categoryService.getCategories({ per_page: 100 });
      const resData = res.data as unknown as { data: Category[] };
      const categories = resData.data || [];
      return categories.find((c: Category) => Number(c.id) === targetId) || null;
    },
    enabled: Boolean(targetId),
  });
}
