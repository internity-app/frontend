import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { useQuery } from "@tanstack/react-query";
import { usersService, rolesPermissionsService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, QueryParams } from "@/types";

export function useSchoolUsersQuery(params?: QueryParams) {
  const queryParams = { ...params, role_type: "school" };

  return usePaginatedQuery<User>(
    queryKeys.schoolUsers(queryParams),
    () => usersService.getUsers(queryParams),
    { placeholderData: (previousData) => previousData },
  );
}

export function useSchoolRolesQuery() {
  return useQuery<Role[]>({
    queryKey: queryKeys.schoolRoles(),
    queryFn: async () => {
      const res = await rolesPermissionsService.getRoles();
      const allRoles: Role[] = res.data?.data || [];
      return allRoles.filter(
        (role: Role) =>
          !role.role_type || role.role_type.toLowerCase() === "school",
      );
    },
  });
}

export function useSchoolUserDetailQuery(
  id: number | string | null,
  enabled = true,
): import("@tanstack/react-query").UseQueryResult<User | null, Error> {
  return useQuery<User | null>({
    queryKey: queryKeys.schoolUserDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await usersService.getUserById(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled,
  });
}


