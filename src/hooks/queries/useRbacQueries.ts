import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { RoleAdmin, Role, PermissionItem, PaginatedMeta } from "@/types";

export function useRolesQuery(params?: Record<string, unknown>) {
  return usePaginatedQuery<RoleAdmin>(
    queryKeys.roles(params),
    () => userService.getRoles(params),
    { placeholderData: (previousData) => previousData }
  );
}

export function useRoleDetailQuery(id: number | string | null) {
  const roleId = id ? Number(id) : 0;
  return useQuery<RoleAdmin | null>({
    queryKey: queryKeys.roleDetail(roleId),
    queryFn: async () => {
      if (!roleId) return null;

      // 1. Fetch roles list to get role info
      const rolesRes = await userService.getRoles();
      const rolesList: RoleAdmin[] = rolesRes.data?.data || [];
      const targetRole = rolesList.find((r) => Number(r.id) === roleId) || null;

      if (!targetRole) return null;

      // 2. Fetch assigned permission IDs for this role
      try {
        const permRes = await userService.getRolePermissions(roleId);
        const permList = permRes.data?.data || [];
        
        const permissionIds = permList.map((p: number | string | { id: number }) => {
          if (typeof p === "number") return p;
          if (typeof p === "string") return Number(p) || 0;
          return Number(p.id) || 0;
        }).filter((val: number) => val > 0);

        return {
          ...targetRole,
          permissions: permList as unknown as { id: number; code: string }[],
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
      return res.data.data || [];
    },
  });
}

export function useAssignableRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      return res.data?.data || [];
    },
    enabled,
  });
}
