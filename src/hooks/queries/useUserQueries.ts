import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, QueryParams } from "@/types";

export function useUsersQuery(params?: QueryParams) {
  return usePaginatedQuery<User>(
    queryKeys.users(params || {}),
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
      return res.data || null;
    },
    enabled: Boolean(targetId),
  });
}
