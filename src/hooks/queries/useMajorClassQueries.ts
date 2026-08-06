import { useQuery } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Major, ClassModel, PaginatedMeta, User } from "@/types";

function extractMajorsAndMeta(payload: unknown, params?: Record<string, unknown>): { data: Major[]; meta: PaginatedMeta } {
  let dataList: Major[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as Major[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as Major[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as Major[];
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

function extractClassesAndMeta(payload: unknown, params?: Record<string, unknown>): { data: ClassModel[]; meta: PaginatedMeta } {
  let dataList: ClassModel[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as ClassModel[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as ClassModel[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as ClassModel[];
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

export function useMajorsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.majors(params),
    queryFn: async () => {
      const res = await academicService.getMajors(params);
      return extractMajorsAndMeta(res.data, params);
    },
    enabled,
    placeholderData: (previousData) => previousData,
  });
}

export function useMajorDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.majorDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getMajorById(id);
      return (res.data?.data || res.data || null) as Major | null;
    },
    enabled: Boolean(id),
  });
}

export function useClassesQuery(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.classes(params),
    queryFn: async () => {
      const res = await academicService.getClasses(params);
      return extractClassesAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useClassDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.classDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await academicService.getClassById(id);
      return (res.data?.data || res.data || null) as ClassModel | null;
    },
    enabled: Boolean(id),
  });
}

export function useSupervisorsQuery() {
  return useQuery({
    queryKey: queryKeys.supervisors(),
    queryFn: async () => {
      const res = await academicService.getSupervisors();
      const raw = res.data;
      if (Array.isArray(raw)) return raw as User[];
      if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) {
        return (raw as Record<string, unknown>).data as User[];
      }
      return [] as User[];
    },
  });
}
