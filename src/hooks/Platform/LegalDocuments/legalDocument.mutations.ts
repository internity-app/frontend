import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { LegalDocumentService } from '@/services/Platform/LegalDocuments/legalDocument.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { UpdateLegalDocumentPayload } from '@/types/Platform/LegalDocuments/legalDocument';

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

export const useUpdateLegalDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: UpdateLegalDocumentPayload }) =>
      LegalDocumentService.updateLegalDocument(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['legalDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['legalDocument'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeleteLegalDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: LegalDocumentService.deleteLegalDocument,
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
