import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, UserPayload, AssignRolePayload } from "@/types";

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, UserPayload>({
    mutationFn: (payload) => userService.createUser(payload),
    onSuccess: () => {
      toast.success("Pengguna baru berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number; payload: UserPayload }>({
    mutationFn: ({ id, payload }) => userService.updateUser(id, payload),
    onSuccess: () => {
      toast.success("Data pengguna berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: (id: number) => userService.deleteUser(id),
    onSuccess: () => {
      toast.success("Pengguna berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useAssignRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number; payload: AssignRolePayload }>({
    mutationFn: ({ id, payload }) =>
      userService.updateUser(id, payload as unknown as UserPayload),
    onSuccess: () => {
      toast.success("Role pengguna berhasil ditugaskan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export const useUpdateUserWithProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<unknown>,
    AxiosError<ApiErrorResponse>,
    { id: number; payload: Partial<UserPayload> }
  >({
    mutationFn: async ({ id, payload }) => {
      return await userService.updateUser(id, payload as UserPayload);
    },onSuccess: () => {
      toast.success("Role pengguna berhasil ditugaskan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
};
