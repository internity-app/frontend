import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, UserPayload, User } from "@/types";

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, UserPayload>({
    mutationFn: (payload) => userService.createUser(payload),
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

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, { id: number; payload: UserPayload }>({
    mutationFn: ({ id, payload }) => userService.updateUser(id, payload),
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

  return useMutation<AxiosResponse<{ message?: string; data?: void }>, AxiosError<ApiErrorResponse>, number>({
    mutationFn: (id: number) => userService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

