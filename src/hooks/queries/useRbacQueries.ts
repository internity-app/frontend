import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useRbacRolesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["rbacRoles"],
    queryFn: async () => {
      const res = await api.get("/v1/system/roles");
      return res.data || [];
    },
    enabled
  });
};

export const useRbacRoleDetailQuery = (roleId: string, enabled = true) => {
  return useQuery({
    queryKey: ["rbacRoleDetail", roleId],
    queryFn: async () => {
      if (!roleId) return null;
      const res = await api.get(`/v1/system/roles/${roleId}`);
      return res.data;
    },
    enabled: enabled && !!roleId
  });
};

export const useSystemPermissionsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["systemPermissions"],
    queryFn: async () => {
      const res = await api.get("/v1/system/permissions");
      return res.data || [];
    },
    enabled
  });
};

export const useActivePermissionsQuery = (roleId: string, enabled = true) => {
  return useQuery({
    queryKey: ["activePermissions", roleId],
    queryFn: async () => {
      if (!roleId) return [];
      const res = await api.get(`/v1/system/roles/${roleId}/permissions`);
      return res.data || [];
    },
    enabled: enabled && !!roleId
  });
};
