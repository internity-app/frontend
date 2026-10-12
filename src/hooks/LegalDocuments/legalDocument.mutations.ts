import { useMutation } from '@tanstack/vue-query';
import { PublicLegalDocumentService } from '@/services/LegalDocuments/legalDocument.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useSubmitLegalDocumentConsentMutation = () => {
  return useMutation({
    mutationFn: PublicLegalDocumentService.submitConsent,
    onSuccess: (res) => {
      toast.success(res.message);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
