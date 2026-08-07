import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useCreateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await userService.createUser(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf sekolah berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: ["school-users"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useUpdateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await userService.updateUser(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data staf sekolah berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: ["school-users"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.userDetail(Number(variables.id)) });
    },
  });
}

export function useDeleteSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await userService.deleteUser(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Akun staf sekolah berhasil dinonaktifkan.");
      queryClient.invalidateQueries({ queryKey: ["school-users"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
