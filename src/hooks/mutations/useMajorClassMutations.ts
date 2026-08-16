import { useMutation, useQueryClient } from "@tanstack/react-query";
import { academicService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { MajorPayload, ClassPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, MajorPayload>({
    mutationFn: async (payload) => {
      return await academicService.createMajor(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useUpdateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: MajorPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await academicService.updateMajor(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majorDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useDeleteMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await academicService.deleteMajor(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useCreateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, ClassPayload>({
    mutationFn: async (payload) => {
      return await academicService.createClass(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useUpdateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: ClassPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await academicService.updateClass(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

export function useDeleteClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await academicService.deleteClass(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
