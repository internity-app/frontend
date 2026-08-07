import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { User, Role, PaginatedMeta, QueryParams } from "@/types";

export function useSchoolUsersQuery(params?: QueryParams) {
  const queryParams = { ...params, role_type: "school" };

  return useQuery<{ data: User[]; meta: PaginatedMeta }>({
    queryKey: queryKeys.schoolUsers(queryParams as Record<string, unknown>),
    queryFn: async () => {
      const res = await userService.getUsers(queryParams);
      const resData = res.data as unknown as {
        data: User[];
        current_page?: number;
        last_page?: number;
        total?: number;
        per_page?: number;
      };

      const users = resData.data || [];
      const currentPage = Number(resData.current_page || params?.page || 1);
      const perPage = Number(resData.per_page || params?.per_page || 10);
      const total = Number(resData.total ?? users.length);
      const lastPage = Number(resData.last_page || Math.max(1, Math.ceil(total / perPage)));

      return {
        data: users,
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

export function useSchoolRolesQuery() {
  return useQuery<Role[]>({
    queryKey: ["school-roles"],
    queryFn: async () => {
      const res = await userService.getRoles({ role_type: "school" });
      const resData = res.data as unknown as { data: Role[] } | Role[];
      const allRoles = Array.isArray(resData) ? resData : resData.data || [];
      return allRoles.filter((role: Role) => !role.role_type || role.role_type.toLowerCase() === "school");
    },
  });
}

export function useSchoolUserDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<User | null>({
    queryKey: ["school-users", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await userService.getUserById(id);
      const resData = res.data as unknown as { data: User } | User;
      if (resData && typeof resData === "object" && "data" in resData) {
        return (resData as { data: User }).data;
      }
      return (resData as User) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}
