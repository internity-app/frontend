import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useUsersQuery = (page: number, perPage: number, search: string, filterRoleId: string, enabled = true) => {
  return useQuery({
    queryKey: ["users", search, filterRoleId, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (filterRoleId) {
        params.role_id = filterRoleId;
      }
      const res = await api.get("/v1/system/users", { params });
      return {
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const useRolesListQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allRolesList"],
    queryFn: async () => {
      const res = await api.get("/v1/system/roles");
      return res.data || [];
    },
    enabled
  });
};

export const useAllGuardiansQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allGuardiansGlobal"],
    queryFn: async () => {
      const res = await api.get("/v1/school/guardians", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useAssignableRolesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["assignableRoles"],
    queryFn: async () => {
      try {
        const res = await api.get("/v1/system/assignable-roles");
        const roles = res.data?.data || res.data || [];
        if (Array.isArray(roles) && roles.length > 0) {
          return roles;
        }
      } catch (err) {
        console.warn("Failed to fetch assignable-roles, falling back to /v1/system/roles", err);
      }
      const fallbackRes = await api.get("/v1/system/roles");
      return fallbackRes.data?.data || fallbackRes.data || [];
    },
    enabled
  });
};

export const useUserDetailQuery = (userId: string, enabled = true) => {
  return useQuery({
    queryKey: ["userDetail", userId],
    queryFn: async () => {
      if (!userId) return null;
      const res = await api.get(`/v1/system/users/${userId}`);
      return res.data || null;
    },
    enabled: enabled && !!userId
  });
};

export const useGuardianProfileSearchQuery = (username: string, enabled = true) => {
  return useQuery({
    queryKey: ["guardianProfileSearch", username],
    queryFn: async () => {
      if (!username) return null;
      const res = await api.get("/v1/school/guardians", {
        params: { search: username, per_page: 10 }
      });
      return res.data?.data || res.data || [];
    },
    enabled: enabled && !!username
  });
};

export const useAllUsersQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allUsersList"],
    queryFn: async () => {
      const res = await api.get("/v1/system/users", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
