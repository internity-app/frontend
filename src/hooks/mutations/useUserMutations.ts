import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => userService.createUser(payload),
    onSuccess: () => {
      toast.success("Pengguna baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
      userService.updateUser(id, payload),
    onSuccess: () => {
      toast.success("Data pengguna berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => userService.deleteUser(id),
    onSuccess: () => {
      toast.success("Pengguna berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
