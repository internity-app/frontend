import { useQuery } from "@tanstack/react-query";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Category, PaginatedMeta, QueryParams } from "@/types";

function extractCategoriesAndMeta(payload: unknown, params?: QueryParams): { data: Category[]; meta: PaginatedMeta } {
  let dataList: Category[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as Category[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as Category[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as Category[];
        metaObj = (innerRec.meta && typeof innerRec.meta === "object")
          ? (innerRec.meta as Record<string, unknown>)
          : innerRec;
      }
    }
  }

  const perPageVal = Number(params?.per_page || metaObj.per_page || 10);
  const currentPageVal = Number(params?.page || metaObj.current_page || 1);
  const totalVal = Number(metaObj.total ?? dataList.length);
  const lastPageVal = Number(metaObj.last_page || Math.max(1, Math.ceil(totalVal / (perPageVal || 1))));

  return {
    data: dataList,
    meta: {
      current_page: currentPageVal,
      last_page: lastPageVal,
      total: totalVal,
      per_page: perPageVal,
      from: Number(metaObj.from || (currentPageVal - 1) * perPageVal + 1),
      to: Number(metaObj.to || Math.min(currentPageVal * perPageVal, totalVal)),
    },
  };
}

export function useCategoriesQuery(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.categories(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await categoryService.getCategories(params);
      return extractCategoriesAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useCategoryDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.categoryDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await categoryService.getCategoryById(id);
      return (res.data?.data || res.data || null) as Category | null;
    },
    enabled: Boolean(id),
  });
}
