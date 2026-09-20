import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, User } from "@/types";
import { UserAccountInput } from "@/schemas/system/userSchema";
import { usersService } from "@/services";

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, UserAccountInput>({
    mutationFn: (payload) => usersService.createUser(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<User>, AxiosError<ApiErrorResponse>, { id: number; payload: Partial<UserAccountInput> }>({
    mutationFn: ({ id, payload }) => usersService.updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: (id: number) => usersService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
