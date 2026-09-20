import { AxiosResponse } from 'axios';
import { ApiErrorResponse, ClassModel, ClassPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { classesService } from '@/services';

export function useCreateClassMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ClassModel>, AxiosError<ApiErrorResponse>, ClassPayload>({
    mutationFn: async (payload) => {
      return await classesService.createClass(payload);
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

  return useMutation<AxiosResponse<ClassModel>, AxiosError<ApiErrorResponse>, { id: number | string; payload: ClassPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await classesService.updateClass(id, payload);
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

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await classesService.deleteClass(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}

