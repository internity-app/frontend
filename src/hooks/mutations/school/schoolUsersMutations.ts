import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { usersService } from "@/services";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, User } from "@/types";
import { UserAccountInput } from "@/schemas/system/userSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, UserAccountInput>({
    mutationFn: async (payload: UserAccountInput) => {
      return await usersService.createUser(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      toast.success("Pengguna sekolah berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<UserAccountInput> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<UserAccountInput> }) => {
      return await usersService.updateUser(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUserDetail(Number(variables.id)) });
      toast.success("Data pengguna sekolah berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await usersService.deleteUser(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      toast.success("Pengguna sekolah berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
