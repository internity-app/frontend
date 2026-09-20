import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/constants/queryKeys";
import { RoleAdmin, Role, PermissionItem } from "@/types";
import { rolesPermissionsService } from "@/services";

export function useRolesQuery() {
  return useQuery<{ data: RoleAdmin[] }>({
    queryKey: queryKeys.roles(),
    queryFn: async () => {
      const res = await rolesPermissionsService.getRoles();
      return res.data;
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

      const rolesRes = await rolesPermissionsService.getRoles();
      const rolesList: RoleAdmin[] = rolesRes.data?.data || [];
      const targetRole = rolesList.find((r) => Number(r.id) === roleId) || null;

      if (!targetRole) return null;

      try {
        const permRes = await rolesPermissionsService.getRolePermissions(roleId);
        const permList = permRes.data?.data || [];

        return {
          ...targetRole,
          permissions: permList.map((id) => ({ id, code: "", action: "" })),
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
      const res = await rolesPermissionsService.getPermissions();
      return res.data.data || [];
    },
  });
}

export function useAssignableRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await rolesPermissionsService.getAssignableRoles();
      return res.data?.data || [];
    },
    enabled,
  });
}



