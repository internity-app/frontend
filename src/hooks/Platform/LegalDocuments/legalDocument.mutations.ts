import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { LegalDocumentService } from '@/services/Platform/LegalDocuments/legalDocument.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';


export const useCreateLegalDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: LegalDocumentService.createLegalDocument,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['legalDocuments'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const usePublishLegalDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: LegalDocumentService.publishLegalDocument,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['legalDocuments'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
