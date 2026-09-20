import { useMutation, useQueryClient } from "@tanstack/react-query";
import { documentationsService } from "@/services/student/documentationsService";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, Documentation } from "@/types";
import { AxiosError } from "axios";

export function useCreateDocumentationMutation() {
  const queryClient = useQueryClient();

  return useMutation<Documentation, AxiosError<ApiErrorResponse>, FormData>({
    mutationFn: async (payload) => {
      const res = await documentationsService.createDocumentation(payload);
      return res.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.documentations() });
    },
  });
}

export function useUpdateDocumentationMutation() {
  const queryClient = useQueryClient();

  return useMutation<Documentation, AxiosError<ApiErrorResponse>, { id: number | string; payload: FormData }>({
    mutationFn: async ({ id, payload }) => {
      const res = await documentationsService.updateDocumentation(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.documentations() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.documentationDetail(variables.id) });
    },
  });
}

export function useDeleteDocumentationMutation() {
  const queryClient = useQueryClient();

  return useMutation<null, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await documentationsService.deleteDocumentation(id);
      return res.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.documentations() });
    },
  });
}
