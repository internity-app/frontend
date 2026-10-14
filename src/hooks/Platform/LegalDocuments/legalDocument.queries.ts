import { useQuery } from '@tanstack/vue-query';
import { LegalDocumentService } from '@/services/Platform/LegalDocuments/legalDocument.service';
import type { LegalDocumentFilters } from '@/types/Platform/LegalDocuments/legalDocument';
import type { Ref } from 'vue';
import { unref } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useLegalDocumentsQuery = (filters: Ref<LegalDocumentFilters> | LegalDocumentFilters) => {
  return useQuery({
    queryKey: ['legalDocuments', filters],
    queryFn: () => LegalDocumentService.getLegalDocuments(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useLegalDocumentDetailQuery = (id: Ref<number | string | null | undefined> | number | string | null | undefined) => {
  return useQuery({
    queryKey: ['legalDocument', id],
    queryFn: () => LegalDocumentService.getLegalDocumentDetail(unref(id)!),
    enabled: () => !!unref(id),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
