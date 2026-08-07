import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AuditLog, LoginHistory, PaginatedMeta, QueryParams } from "@/types";

function extractAuditLogsAndMeta(payload: unknown, params?: QueryParams): { data: AuditLog[]; meta: PaginatedMeta } {
  let dataList: AuditLog[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as AuditLog[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as AuditLog[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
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

function extractLoginHistoriesAndMeta(payload: unknown, params?: QueryParams): { data: LoginHistory[]; meta: PaginatedMeta } {
  let dataList: LoginHistory[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as LoginHistory[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as LoginHistory[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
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

export function useAuditLogsQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.auditLogs(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await systemService.getAuditLogs(params);
      return extractAuditLogsAndMeta(res.data, params);
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });
}

export function useLoginHistoriesQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery({
    queryKey: ["login-histories", params],
    queryFn: async () => {
      const res = await systemService.getLoginHistories(params);
      return extractLoginHistoriesAndMeta(res.data, params);
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });
}
