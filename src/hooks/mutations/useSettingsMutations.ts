import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService, systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Record<string, unknown>) => userService.updateProfile(data),
    onSuccess: () => {
      toast.success("Profil berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.profile() });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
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
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
