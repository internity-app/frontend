import { useQuery } from "@tanstack/react-query";
import { studentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Student, PaginatedMeta, QueryParams } from "@/types";

function extractStudentsAndMeta(payload: unknown, params?: QueryParams): { data: Student[]; meta: PaginatedMeta } {
  let dataList: Student[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as Student[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as Student[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as Student[];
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

export function useStudentsQuery(params?: QueryParams) {
  return useQuery({
    queryKey: queryKeys.students(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await studentService.getStudents(params);
      return extractStudentsAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useStudentDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.studentDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await studentService.getStudentById(id);
      return (res.data?.data || res.data || null) as Student | null;
    },
    enabled: Boolean(id),
  });
}
