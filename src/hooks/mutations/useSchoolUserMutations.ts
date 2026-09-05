import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { userService } from "@/services";
import { AxiosResponse, AxiosError } from "axios";
import { SchoolUserPayload, ApiErrorResponse, User } from "@/types";

export function useCreateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, SchoolUserPayload>({
    mutationFn: async (payload: SchoolUserPayload) => {
      return await userService.createUser(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}

export function useUpdateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: User }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolUserPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolUserPayload }) => {
      return await userService.updateUser(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUserDetail(Number(variables.id)) });
    },
  });
}

export function useDeleteSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await userService.deleteUser(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}
