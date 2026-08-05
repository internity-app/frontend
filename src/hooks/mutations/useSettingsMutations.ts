import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => userService.updateProfile(data),
    onSuccess: () => {
      toast.success("Profil berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
  });
}

export function useUploadSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => systemService.uploadSignature(formData),
    onSuccess: () => {
      toast.success("Tanda tangan digital berhasil diunggah.");
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}

export function useDeleteSignatureMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => systemService.deleteSignature(),
    onSuccess: () => {
      toast.success("Tanda tangan digital berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.signature() });
    },
  });
}
