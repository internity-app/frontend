import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { SchoolUserPayload, UserPayload, ApiErrorResponse } from "@/types";

export function useCreateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, SchoolUserPayload>({
    mutationFn: async (payload: SchoolUserPayload) => {
      // userService.createUser still expects UserPayload, so we cast it safely since SchoolUserPayload extends it
      const res = await userService.createUser(payload as unknown as UserPayload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf sekolah berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}

export function useUpdateSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolUserPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolUserPayload }) => {
      const res = await userService.updateUser(id, payload as unknown as UserPayload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data staf sekolah berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUserDetail(Number(variables.id)) });
    },
  });
}

export function useDeleteSchoolUserMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await userService.deleteUser(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Akun staf sekolah berhasil dinonaktifkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schoolUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
}
