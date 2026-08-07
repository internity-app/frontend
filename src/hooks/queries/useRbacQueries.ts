import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { RoleAdmin, Role, PermissionItem, PaginatedMeta } from "@/types";

export function useRolesQuery(params?: Record<string, unknown>) {
  return useQuery<{ data: RoleAdmin[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.roles(params),
    queryFn: async () => {
      const res = await userService.getRoles(params);
      const resData = res.data as unknown as {
        data: RoleAdmin[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      } | RoleAdmin[];

      const rolesList: RoleAdmin[] = Array.isArray(resData) ? resData : resData?.data || [];
      const currentPage = Number((!Array.isArray(resData) && resData?.current_page) || params?.page || 1);
      const perPage = Number((!Array.isArray(resData) && resData?.per_page) || params?.per_page || 10);
      const total = Number((!Array.isArray(resData) && resData?.total) ?? rolesList.length);
      const lastPage = Number((!Array.isArray(resData) && resData?.last_page) || Math.max(1, Math.ceil(total / perPage)));

      // Client-side pagination if backend returns unpaginated array
      const isPaginatedByBackend = !Array.isArray(resData) && Boolean(resData?.current_page);
      let paginatedData = rolesList;
      if (!isPaginatedByBackend && rolesList.length > perPage) {
        const start = (currentPage - 1) * perPage;
        paginatedData = rolesList.slice(start, start + perPage);
      }

      return {
        data: paginatedData,
        meta: {
          current_page: currentPage,
          last_page: lastPage,
          total,
          per_page: perPage,
          from: (currentPage - 1) * perPage + 1,
          to: Math.min(currentPage * perPage, total),
        },
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useRoleDetailQuery(id: number | string | null) {
  const roleId = id ? Number(id) : 0;
  return useQuery<RoleAdmin | null>({
    queryKey: queryKeys.roleDetail(roleId),
    queryFn: async () => {
      if (!roleId) return null;

      // 1. Fetch roles list to get role info (name, role_type, description)
      const rolesRes = await userService.getRoles();
      const rolesRaw = rolesRes.data as unknown as { data: RoleAdmin[] } | RoleAdmin[];
      const rolesList: RoleAdmin[] = Array.isArray(rolesRaw) ? rolesRaw : rolesRaw?.data || [];
      const targetRole = rolesList.find((r) => Number(r.id) === roleId) || null;

      if (!targetRole) return null;

      // 2. Fetch assigned permission IDs for this role
      try {
        const permRes = await userService.getRolePermissions(roleId);
        const permRaw = permRes.data as unknown as { data: (number | { id: number; code: string })[] } | (number | { id: number; code: string })[];
        const permList = Array.isArray(permRaw) ? permRaw : permRaw?.data || [];
        
        const permissionIds = permList.map((p) => {
          if (typeof p === "number") return p;
          if (typeof p === "string") return Number(p) || 0;
          return Number(p.id) || 0;
        }).filter((val) => val > 0);

        return {
          ...targetRole,
          permissions: permissionIds as unknown as { id: number; code: string }[],
        };
      } catch {
        return targetRole;
      }
    },
    enabled: Boolean(roleId),
  });
}

export function usePermissionsQuery() {
  return useQuery<PermissionItem[]>({
    queryKey: queryKeys.permissions(),
    queryFn: async () => {
      const res = await userService.getPermissions();
      const resData = res.data as unknown as { data: PermissionItem[] } | PermissionItem[];
      if (Array.isArray(resData)) return resData;
      return resData?.data || [];
    },
  });
}

export function useAssignableRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: ["roles", "assignable"],
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      const resData = res.data as unknown as { data: Role[] } | Role[];
      if (Array.isArray(resData)) return resData;
      return resData?.data || [];
    },
    enabled,
  });
}
