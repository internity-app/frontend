import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { CreateRolePayload, UpdateRolePayload, RoleAdmin } from "@/types";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: RoleAdmin }>, AxiosError<ApiErrorResponse>, CreateRolePayload>({
    mutationFn: async (payload) => {
      const permIds = payload.permission_ids || [];

      // 1. Buat peran via POST /v1/system/roles
      const createRes = await userService.createRole({
        name: payload.name,
        role_type: payload.role_type,
        description: payload.description,
      });

      const newRoleData = createRes.data?.data || createRes.data;
      const newRoleId = (newRoleData as RoleAdmin)?.id;

      // 2. Jika ada wewenang tercentang, sync permissions via PUT /v1/system/roles/{id}/permissions
      if (newRoleId && Array.isArray(permIds) && permIds.length > 0) {
        await userService.updateRole(newRoleId, {
          permission_ids: permIds,
        });
      }

      return createRes;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions() });
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: RoleAdmin }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateRolePayload }>({
    mutationFn: ({ id, payload }) => {
      const permIds = payload.permission_ids || [];
      const fullPayload = {
        permission_ids: permIds,
      };
      return userService.updateRole(id, fullPayload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.roleDetail(Number(variables.id)) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions() });
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => userService.deleteRole(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions() });
    },
  });
}
