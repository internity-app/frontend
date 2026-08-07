import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const permIds = (payload.permission_ids || payload.permissions || []) as number[];

      // 1. Buat peran via POST /v1/system/roles
      const createRes = await userService.createRole({
        name: payload.name,
        role_type: payload.role_type,
        description: payload.description,
      });

      const newRoleData = createRes.data?.data || createRes.data;
      const newRoleId = newRoleData?.id;

      // 2. Jika ada wewenang tercentang, sync permissions via PUT /v1/system/roles/{id}/permissions
      if (newRoleId && Array.isArray(permIds) && permIds.length > 0) {
        await userService.updateRole(newRoleId, {
          permission_ids: permIds,
        });
      }

      return createRes;
    },
    onSuccess: () => {
      toast.success("Peran otorisasi baru berhasil dibuat.");
      queryClient.invalidateQueries({ queryKey: ["rbac"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const permIds = (payload.permission_ids || payload.permissions || []) as number[];
      const fullPayload = {
        permission_ids: permIds,
      };
      return userService.updateRole(id, fullPayload);
    },
    onSuccess: (_, variables) => {
      toast.success("Peran otorisasi berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["rbac"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.roleDetail(Number(variables.id)) });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => userService.deleteRole(id),
    onSuccess: () => {
      toast.success("Peran otorisasi berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: ["rbac"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
