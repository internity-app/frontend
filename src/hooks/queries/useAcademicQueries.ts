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
    }
    metaObj = rec;
  }

  const perPageVal = Number(metaObj.per_page || params?.per_page || 15);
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
    }
    metaObj = rec;
  }

  const perPageVal = Number(metaObj.per_page || params?.per_page || 15);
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
  return useQuery<{ data: AcademicYear[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.academicYears(params),
    queryFn: async () => {
      const res = await academicService.getAcademicYears(params);
      return extractAcademicYearsAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useAcademicYearDetailQuery(id: number | string | null) {
  return useQuery<AcademicYear | null>({
    queryKey: queryKeys.academicYearDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getAcademicYearById(id);
      return (res.data || null) as AcademicYear | null;
    },
    enabled: Boolean(id),
  });
}

export function useInternshipPeriodsQuery(params?: Record<string, unknown>) {
  return useQuery<{ data: InternshipPeriod[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.periods(params),
    queryFn: async () => {
      const res = await academicService.getInternshipPeriods(params);
      return extractPeriodsAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useInternshipPeriodDetailQuery(id: number | string | null) {
  return useQuery<InternshipPeriod | null>({
    queryKey: queryKeys.periodDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getInternshipPeriodById(id);
      return (res.data || null) as InternshipPeriod | null;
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
