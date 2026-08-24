import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Category, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export function useCategoriesQuery(params?: QueryParams) {
  return usePaginatedQuery<Category>(
    queryKeys.categories(params as QueryParams),
    () => categoryService.getCategories(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useCategoryDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<Category | null>({
    queryKey: queryKeys.categoryDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await categoryService.getCategories({
        per_page: DEFAULT_PAGE_SIZE,
      });
      const categories = res.data?.data || [];
      return (
        categories.find((c: Category) => Number(c.id) === targetId) || null
      );
    },
    enabled: Boolean(targetId),
  });
}
