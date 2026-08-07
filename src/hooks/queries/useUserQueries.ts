import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, PaginatedMeta } from "@/types";

interface UsersQueryResponse {
  data: User[];
  meta: PaginatedMeta;
}

export function useUsersQuery(params: Record<string, unknown>) {
  return useQuery<UsersQueryResponse>({
    queryKey: queryKeys.users(params),
    queryFn: async () => {
      const res = await userService.getUsers(params);
      const payload = res.data as unknown as Record<string, unknown>;
      const dataList = (Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []) as User[];
      return {
        data: dataList,
        meta: {
          current_page: Number(payload?.current_page || params.page || 1),
          last_page: Number(payload?.last_page || 1),
          total: Number(payload?.total ?? dataList.length),
          per_page: Number(payload?.per_page || params.per_page || 10),
        },
      };
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useUserDetailQuery(id: number | null) {
  return useQuery<User | null>({
    queryKey: queryKeys.userDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await userService.getUserById(id);
      const payload = res.data as unknown as Record<string, unknown>;
      return (payload?.data || payload || null) as User | null;
    },
    enabled: Boolean(id),
  });
}

export function useAssignableRolesQuery() {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      const payload = res.data as unknown as Record<string, unknown> | Role[];
      if (Array.isArray(payload)) return payload as Role[];
      if (payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).data)) {
        return (payload as Record<string, unknown>).data as Role[];
      }
      return [];
    },
  });
}
