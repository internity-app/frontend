import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, PaginatedMeta, QueryParams } from "@/types";

function extractUsersAndMeta(payload: unknown, params?: QueryParams): { data: User[]; meta: PaginatedMeta } {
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

export function useSchoolUsersQuery(params?: QueryParams) {
  const queryParams = { ...params, role_type: "school" };

  return useQuery({
    queryKey: queryKeys.schoolUsers(queryParams as Record<string, unknown>),
    queryFn: async () => {
      const res = await userService.getUsers(queryParams);
      return extractUsersAndMeta(res.data, queryParams);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useSchoolRolesQuery() {
  return useQuery({
    queryKey: ["school-roles"],
    queryFn: async () => {
      const res = await userService.getRoles({ role_type: "school" });
      const raw = res.data;
      let allRoles: Role[] = [];
      if (Array.isArray(raw)) {
        allRoles = raw as Role[];
      } else if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) {
        allRoles = (raw as Record<string, unknown>).data as Role[];
      }

      // Dynamic filtering: Memfilter murni berdasarkan atribut data role_type dari backend
      const schoolRoles = allRoles.filter((role: Role) => {
        if (!role.role_type) return true;
        return role.role_type.toLowerCase() === "school";
      });

      return schoolRoles;
    },
  });
}

export function useSchoolUserDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: ["school-users", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await userService.getUserById(id);
      return (res.data?.data || res.data || null) as User | null;
    },
    enabled: Boolean(id) && enabled,
  });
}
