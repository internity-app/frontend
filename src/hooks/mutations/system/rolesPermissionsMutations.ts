import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RoleAdmin, ApiErrorResponse } from "@/types";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { rolesPermissionsService } from "@/services";
import { RbacRoleInput } from "@/schemas/system/userSchema";

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<RoleAdmin>, AxiosError<ApiErrorResponse>, RbacRoleInput>({
    mutationFn: async (payload) => {
      const permIds = payload.permissions || [];

      const createRes = await rolesPermissionsService.createRole({
        name: payload.name,
        role_type: payload.role_type,
        description: payload.description,
      });

      const newRoleData = createRes.data;
      const newRoleId = newRoleData?.id;

      if (newRoleId && Array.isArray(permIds) && permIds.length > 0) {
        await rolesPermissionsService.updateRole(newRoleId, {
          permissions: permIds,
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

  return useMutation<AxiosResponse<RoleAdmin>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<RbacRoleInput> }>({
    mutationFn: ({ id, payload }) => {
      return rolesPermissionsService.updateRole(id, payload);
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

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => rolesPermissionsService.deleteRole(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.permissions() });
    },
  });
}
