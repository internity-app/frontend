import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => {
      // Ensure both permission_ids and permissions are provided in payload for backend compatibility
      const permIds = (payload.permission_ids || payload.permissions || []) as number[];
      const fullPayload = {
        ...payload,
        permission_ids: permIds,
        permissions: permIds,
      };
      return userService.createRole(fullPayload);
    },
    onSuccess: () => {
      toast.success("Peran otorisasi baru berhasil dibuat.");
      queryClient.invalidateQueries({ queryKey: ["rbac"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const permIds = (payload.permission_ids || payload.permissions || []) as number[];
      const fullPayload = {
        ...payload,
        permission_ids: permIds,
        permissions: permIds,
      };
      return userService.updateRole(id, fullPayload);
    },
    onSuccess: (_, variables) => {
      toast.success("Peran otorisasi berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["rbac"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.roleDetail(Number(variables.id)) });
      queryClient.invalidateQueries({ queryKey: ["users"] });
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
  });
}
