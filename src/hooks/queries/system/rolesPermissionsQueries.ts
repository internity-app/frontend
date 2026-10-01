import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/constants/queryKeys";
import { RoleAdmin, RoleAdminDetail, Role, PermissionItem } from "@/types";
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

export function useRoleDetailQuery(id: number | string | null): import("@tanstack/react-query").UseQueryResult<RoleAdminDetail | null, Error> {
  const roleId = id ? Number(id) : 0;
  return useQuery<RoleAdminDetail | null>({
    queryKey: queryKeys.roleDetail(roleId),
    queryFn: async () => {
      if (!roleId) return null;

      const rolesRes = await rolesPermissionsService.getRoles();
      const rolesList = rolesRes.data.data;
      const targetRole = rolesList.find((r) => Number(r.id) === roleId);

      if (!targetRole) return null;

      const permissionResponse = await rolesPermissionsService.getRolePermissions(roleId);
      return {
        ...targetRole,
        permission_ids: permissionResponse.data.data,
      };
    },
    enabled: Boolean(roleId),
  });
}

export function usePermissionsQuery() {
  return useQuery<PermissionItem[]>({
    queryKey: queryKeys.permissions(),
    queryFn: async () => {
      const res = await rolesPermissionsService.getPermissions();
      return res.data.data.flatMap((module) =>
        module.resources.flatMap((resource) =>
          resource.permissions.map((permission) => ({
            ...permission,
            resource: {
              id: resource.id,
              code: resource.code,
              name: resource.name,
              module: {
                id: module.id,
                code: module.code,
                name: module.name,
              },
            },
          }))
        )
      );
    },
  });
}

export function useAssignableRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await rolesPermissionsService.getAssignableRoles();
      return res.data.data;
    },
    enabled,
  });
}
