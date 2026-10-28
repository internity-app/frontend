import { useQuery, keepPreviousData } from '@tanstack/vue-query';
import { DocumentTemplateService } from '@/services/School/DocumentTemplates/documentTemplate.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { DocumentTemplateFilters } from '@/types/School/DocumentTemplates/documentTemplate';
import { toast } from '@/lib/toast';

export const useDocumentTemplatesQuery = (filters: Ref<DocumentTemplateFilters>) => {
  return useQuery({
    queryKey: ['school-document-templates', 'list', filters],
    queryFn: () => DocumentTemplateService.getTemplates(filters.value),
    placeholderData: keepPreviousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useDocumentTemplateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-document-templates', 'detail', id],
    queryFn: () => DocumentTemplateService.getTemplateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
