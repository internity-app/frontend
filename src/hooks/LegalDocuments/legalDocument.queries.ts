import { useQuery } from '@tanstack/vue-query';
import { PublicLegalDocumentService } from '@/services/LegalDocuments/legalDocument.service';
import type { LegalDocumentType } from '@/types/LegalDocuments/legalDocument';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const usePublicLegalDocumentQuery = (type: Ref<LegalDocumentType | null> | LegalDocumentType) => {
  return useQuery({
    queryKey: ['publicLegalDocument', type],
    queryFn: () => {
      const resolvedType = unref(type);
      if (!resolvedType) throw new Error('Document type is required');
      return PublicLegalDocumentService.getPublicDocument(resolvedType);
    },
    enabled: () => !!unref(type),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
