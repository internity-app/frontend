import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, QueryParams } from "@/types";

export function useUsersQuery(params?: QueryParams) {
  return usePaginatedQuery<User>(
    queryKeys.users((params || {}) as QueryParams),
    () => userService.getUsers(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useUserDetailQuery(id: number | string | null) {
  const targetId = id ? Number(id) : 0;
  return useQuery<User | null>({
    queryKey: queryKeys.userDetail(targetId),
    queryFn: async () => {
      if (!targetId) return null;
      const res = await userService.getUserById(targetId);
      return res.data?.data || null;
    },
    enabled: Boolean(targetId),
  });
}

export function useAssignableRolesQuery() {
  return useQuery<Role[]>({
    queryKey: queryKeys.assignableRoles(),
    queryFn: async () => {
      const res = await userService.getAssignableRoles();
      return res.data.data || [];
    },
  });
}
