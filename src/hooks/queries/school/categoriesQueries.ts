import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { Category, QueryParams } from "@/types";
import { categoriesService } from "@/services";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export function useCategoryDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;

  return useQuery<Category | null>({
    queryKey: queryKeys.categoryDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      try {
        const res = await categoriesService.getCategoryById(targetId);
        if (res.data?.data) {
          return res.data.data;
        }
      } catch {
        // Graceful fallback if backend endpoint does not implement show method
      }

      const res = await categoriesService.getCategories({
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

export function useCategoriesQuery(params?: QueryParams) {
  return usePaginatedQuery<Category>(
    queryKeys.categories(params),
    () => categoriesService.getCategories(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useCategoriesByCompanyQuery(companyId: number | string | null | undefined) {
  const numId = companyId ? Number(companyId) : 0;
  return useQuery<Category[]>({
    queryKey: ["categories", "by-company", numId],
    queryFn: async () => {
      if (!numId) return [];
      const res = await categoriesService.getCategories({ company_id: numId, per_page: 100 });
      return res.data?.data || [];
    },
    enabled: Boolean(numId),
  });
}

