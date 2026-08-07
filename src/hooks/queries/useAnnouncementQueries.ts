import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Announcement, PaginatedMeta, QueryParams } from "@/types";

function extractGenericAndMeta<T>(payload: unknown, params?: QueryParams): { data: T[]; meta: PaginatedMeta } {
  let dataList: T[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as T[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as T[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as T[];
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

export function useAnnouncementsQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery<{ data: Announcement[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.announcements(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await systemService.getAnnouncements(params);
      return extractGenericAndMeta<Announcement>(res.data, params);
    },
    placeholderData: (previousData) => previousData,
    enabled,
  });
}

export function useAnnouncementDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<Announcement | null>({
    queryKey: queryKeys.announcementDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await systemService.getAnnouncementById(id);
      return (res.data || null) as Announcement | null;
    },
    enabled: Boolean(id) && enabled,
  });
}
