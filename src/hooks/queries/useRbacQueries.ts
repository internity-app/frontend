import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { RoleAdmin, Role, PermissionItem, PaginatedMeta } from "@/types";

function extractRolesAndMeta(payload: unknown, params?: Record<string, unknown>): { data: RoleAdmin[]; meta: PaginatedMeta } {
  let dataList: RoleAdmin[] = [];
  let metaObj: Record<string, unknown> = {};

  if (Array.isArray(payload)) {
    dataList = payload as RoleAdmin[];
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    if (Array.isArray(rec.data)) {
      dataList = rec.data as RoleAdmin[];
      metaObj = (rec.meta && typeof rec.meta === "object") ? (rec.meta as Record<string, unknown>) : rec;
    } else if (rec.data && typeof rec.data === "object") {
      const innerRec = rec.data as Record<string, unknown>;
      if (Array.isArray(innerRec.data)) {
        dataList = innerRec.data as RoleAdmin[];
        metaObj = (innerRec.meta && typeof innerRec.meta === "object")
          ? (innerRec.meta as Record<string, unknown>)
          : innerRec;
      }
    }
  }

  const perPageVal = Number(params?.per_page || metaObj.per_page || 10);
  const currentPageVal = Number(params?.page || metaObj.current_page || 1);
  const totalVal = Number(metaObj.total ?? dataList.length);

  // If backend returns a plain unpaginated list (no meta.per_page or meta.current_page from backend), slice client-side!
  const isBackendPaginated = Boolean(metaObj.current_page && metaObj.per_page && Number(metaObj.per_page) > 0);
  let paginatedData = dataList;
  if (!isBackendPaginated && dataList.length > perPageVal) {
    const start = (currentPageVal - 1) * perPageVal;
    paginatedData = dataList.slice(start, start + perPageVal);
  }

  const lastPageVal = Number(
    metaObj.last_page || Math.max(1, Math.ceil(totalVal / (perPageVal || 1)))
  );

  return {
    data: paginatedData,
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

export function useRolesQuery(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.roles(params),
    queryFn: async () => {
      const res = await userService.getRoles(params);
      return extractRolesAndMeta(res.data, params);
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useRoleDetailQuery(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.roleDetail(Number(id || 0)),
    queryFn: async () => {
      if (!id) return null;

      const res = await userService.getRoleById(id);
      const roleData = (res.data?.data || res.data || null) as RoleAdmin | null;
      if (!roleData) return null;

      let perms = roleData.permissions || [];
      if (!perms || perms.length === 0) {
        try {
          const permRes = await userService.getRolePermissions(id);
          const permRaw = permRes.data?.data || permRes.data;
          if (Array.isArray(permRaw)) {
            perms = (permRaw as unknown[]).map((p) => {
              if (typeof p === "number") return { id: p, code: "" };
              if (typeof p === "string") return { id: Number(p) || 0, code: p };
              const obj = p as Record<string, unknown>;
              return { id: Number(obj.id || 0), code: String(obj.code || "") };
            });
          }
        } catch {
          // ignore error
        }
      }

      return {
        ...roleData,
        permissions: perms,
      } as RoleAdmin;
    },
    enabled: Boolean(id),
  });
}

export function usePermissionsQuery() {
  return useQuery({
    queryKey: queryKeys.permissions(),
    queryFn: async () => {
      const res = await userService.getPermissions();
      const raw = res.data;
      if (Array.isArray(raw)) return raw as PermissionItem[];
      if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) {
        return (raw as Record<string, unknown>).data as PermissionItem[];
      }
      return [] as PermissionItem[];
    },
  });
}

export function useAssignableRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: ["roles", "assignable"],
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      const raw = res.data;
      if (Array.isArray(raw)) return raw as Role[];
      if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)) {
        return (raw as Record<string, unknown>).data as Role[];
      }
      return [];
    },
    enabled,
  });
}
