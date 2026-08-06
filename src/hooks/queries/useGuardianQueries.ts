import { useQuery } from "@tanstack/react-query";
import { guardianService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Guardian, Student, PaginatedMeta, QueryParams } from "@/types";

function extractGuardiansAndMeta(payload: unknown, params?: QueryParams): { data: Guardian[]; meta: PaginatedMeta } {
  let dataList: Guardian[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as Guardian[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as Guardian[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as Guardian[];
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

export function useGuardiansQuery(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.guardians(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await guardianService.getGuardians(params);
      return extractGuardiansAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useGuardianDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.guardianDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await guardianService.getGuardianById(id);
      return (res.data?.data || res.data || null) as Guardian | null;
    },
    enabled: Boolean(id),
  });
}

export function useGuardianStudentsQuery(id: number | string | null) {
  return useQuery({
    queryKey: ["guardian-students", id],
    queryFn: async () => {
      if (!id) return [];
      const res = await guardianService.getGuardianStudents(id);
      const raw = res.data?.data || res.data || [];
      return (Array.isArray(raw) ? raw : []) as Student[];
    },
    enabled: Boolean(id),
  });
}
