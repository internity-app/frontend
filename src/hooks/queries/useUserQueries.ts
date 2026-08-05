import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, PaginatedMeta } from "@/types";

function extractUsersAndMeta(payload: unknown, params: Record<string, unknown>): { data: User[]; meta: PaginatedMeta } {
  let dataList: User[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as User[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as User[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as User[];
        metaObj = (innerRec.meta && typeof innerRec.meta === "object")
          ? (innerRec.meta as Record<string, unknown>)
          : innerRec;
      }
    }
  }

  const perPageVal = Number(metaObj.per_page || params.per_page || 10);
  const currentPageVal = Number(metaObj.current_page || params.page || 1);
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

export function useUsersQuery(params: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: async () => {
      const res = await userService.getUsers(params);
      return extractUsersAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useUserDetailQuery(id: number | null) {
  return useQuery({
    queryKey: queryKeys.userDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await userService.getUserById(id);
      return (res.data?.data || res.data || null) as User | null;
    },
    enabled: Boolean(id),
  });
}

export function useAssignableRolesQuery() {
  return useQuery({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      const raw = res.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) {
        return (raw as Record<string, unknown>).data as Role[];
      }
      return [];
    },
  });
}
