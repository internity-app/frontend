import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, UserPayload, AssignRolePayload, User } from "@/types";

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

export function useAssignRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, { id: number; payload: AssignRolePayload }>({
    mutationFn: ({ id, payload }) =>
      userService.updateUser(id, {
        role_ids: payload.role_ids,
        nip: payload.nip,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export const useUpdateUserWithProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<
    AxiosResponse<{ data: User }>,
    AxiosError<ApiErrorResponse>,
    { id: number; payload: Partial<UserPayload> }
  >({
    mutationFn: async ({ id, payload }) => {
      return await userService.updateUser(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
};
