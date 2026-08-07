import { useQuery } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AcademicYear, InternshipPeriod, PaginatedMeta } from "@/types";

function extractAcademicYearsAndMeta(payload: unknown, params?: Record<string, unknown>): { data: AcademicYear[]; meta: PaginatedMeta } {
  let dataList: AcademicYear[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as AcademicYear[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as AcademicYear[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as AcademicYear[];
        metaObj = (innerRec.meta && typeof innerRec.meta === "object")
          ? (innerRec.meta as Record<string, unknown>)
          : innerRec;
      }
    }
  }

  const perPageVal = Number(metaObj.per_page || params?.per_page || 10);
  const currentPageVal = Number(metaObj.current_page || params?.page || 1);
  const totalVal = Number(metaObj.total ?? dataList.length);
  const lastPageVal = Number(metaObj.last_page || Math.ceil(totalVal / (perPageVal || 1)) || 1);

  return {
    data: dataList,
    meta: {
      current_page: currentPageVal,
      last_page: lastPageVal,
      total: totalVal,
      per_page: perPageVal,
      from: Number(metaObj.from || (currentPageVal - 1) * perPageVal + 1),
      to: Number(metaObj.to || (currentPageVal - 1) * perPageVal + dataList.length),
    },
  };
}

function extractPeriodsAndMeta(payload: unknown, params?: Record<string, unknown>): { data: InternshipPeriod[]; meta: PaginatedMeta } {
  let dataList: InternshipPeriod[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as InternshipPeriod[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as InternshipPeriod[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as InternshipPeriod[];
        metaObj = (innerRec.meta && typeof innerRec.meta === "object")
          ? (innerRec.meta as Record<string, unknown>)
          : innerRec;
      }
    }
  }

  const perPageVal = Number(metaObj.per_page || params?.per_page || 10);
  const currentPageVal = Number(metaObj.current_page || params?.page || 1);
  const totalVal = Number(metaObj.total ?? dataList.length);
  const lastPageVal = Number(metaObj.last_page || Math.ceil(totalVal / (perPageVal || 1)) || 1);

  return {
    data: dataList,
    meta: {
      current_page: currentPageVal,
      last_page: lastPageVal,
      total: totalVal,
      per_page: perPageVal,
      from: Number(metaObj.from || (currentPageVal - 1) * perPageVal + 1),
      to: Number(metaObj.to || (currentPageVal - 1) * perPageVal + dataList.length),
    },
  };
}

export function useAcademicYearsQuery(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.academicYears(params),
    queryFn: async () => {
      const res = await academicService.getAcademicYears(params);
      return extractAcademicYearsAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useAcademicYearDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.academicYearDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getAcademicYearById(id);
      return (res.data?.data || res.data || null) as AcademicYear | null;
    },
    enabled: Boolean(id),
  });
}

export function useInternshipPeriodsQuery(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.periods(params),
    queryFn: async () => {
      const res = await academicService.getInternshipPeriods(params);
      return extractPeriodsAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useInternshipPeriodDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.periodDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getInternshipPeriodById(id);
      return (res.data?.data || res.data || null) as InternshipPeriod | null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: ["supervisors", params],
    queryFn: async () => {
      const res = await academicService.getSupervisors(params);
      const raw = res.data;
      if (Array.isArray(raw)) return { data: raw };
      if (raw && typeof raw === "object") {
        const rec = raw as Record<string, unknown>;
        if (Array.isArray(rec.data)) return { data: rec.data };
      }
      return { data: [] };
    },
    enabled,
  });
}
