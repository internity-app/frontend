import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Category, QueryParams } from "@/types";

export function useCategoriesQuery(params?: QueryParams) {
  return usePaginatedQuery<Category>(
    queryKeys.categories(params as Record<string, unknown>),
    () => categoryService.getCategories(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useCategoryDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<Category | null>({
    queryKey: queryKeys.categoryDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await categoryService.getCategories({ per_page: 100 });
      const categories = res.data?.data || res.data || [];
      return categories.find((c: Category) => Number(c.id) === targetId) || null;
    },
    enabled: Boolean(targetId),
  });
}
