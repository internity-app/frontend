import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, PaginatedMeta, QueryParams } from "@/types";

export function useUsersQuery(params?: QueryParams) {
  return useQuery<{ data: User[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.users((params || {}) as Record<string, unknown>),
    queryFn: async () => {
      const res = await userService.getUsers(params);
      const resData = res.data as unknown as {
        data: User[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const usersList = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? usersList.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: usersList,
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

export function useUserDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;
  return useQuery<User | null>({
    queryKey: queryKeys.userDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await userService.getUserById(targetId);
      const resData = res.data as unknown as { data: User } | User;
      if (resData && typeof resData === "object" && "data" in resData) {
        return (resData as { data: User }).data;
      }
      return (resData as User) || null;
    },
    enabled: Boolean(targetId),
  });
}

export function useAssignableRolesQuery() {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      const resData = res.data as unknown as { data: Role[] } | Role[];
      if (Array.isArray(resData)) return resData;
      return resData.data || [];
    },
  });
}
