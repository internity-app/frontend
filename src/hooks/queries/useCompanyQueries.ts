import { useQuery } from "@tanstack/react-query";
import { companyService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Company, CompanyBranch, PaginatedMeta, QueryParams } from "@/types";

function extractCompaniesAndMeta(payload: unknown, params?: QueryParams): { data: Company[]; meta: PaginatedMeta } {
  let dataList: Company[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as Company[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as Company[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as Company[];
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

function extractBranchesAndMeta(payload: unknown, params?: QueryParams): { data: CompanyBranch[]; meta: PaginatedMeta } {
  let dataList: CompanyBranch[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as CompanyBranch[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as CompanyBranch[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as CompanyBranch[];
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

export function useCompaniesQuery(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.companies(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await companyService.getSchoolCompanies(params);
      return extractCompaniesAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useCompanyDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.companyDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getSchoolCompanyById(id);
      return (res.data?.data || res.data || null) as Company | null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanyBranchesQuery(params?: QueryParams, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.branches(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await companyService.getBranches(params);
      return extractBranchesAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
    enabled,
  });
}

export function useCompanyBranchDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.branchDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyService.getBranchById(id);
      return (res.data?.data || res.data || null) as CompanyBranch | null;
    },
    enabled: Boolean(id) && enabled,
  });
}
