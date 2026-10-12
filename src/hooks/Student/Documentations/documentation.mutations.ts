import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentDocumentationService } from '@/services/Student/Documentations/documentation.service';
import type { DocumentationPayload, UpdateDocumentationPayload } from '@/types/Student/Documentations/documentation';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useCreateStudentDocumentationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DocumentationPayload) => StudentDocumentationService.createDocumentation(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-documentations'] });
    },
    onError,
  });
};

export const useUpdateStudentDocumentationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateDocumentationPayload }) =>
      StudentDocumentationService.updateDocumentation(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-documentations'] });
    },
    onError,
  });
};

export const useDeleteStudentDocumentationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => StudentDocumentationService.deleteDocumentation(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-documentations'] });
    },
    onError,
  });
};
