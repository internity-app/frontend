import { useQuery } from '@tanstack/vue-query';
import { StudentDocumentationService } from '@/services/Student/Documentations/documentation.service';
import type { DocumentationFilters } from '@/types/Student/Documentations/documentation';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentDocumentationsQuery = (filters: Ref<DocumentationFilters>) => {
  return useQuery({
    queryKey: ['student-documentations', filters],
    queryFn: () => StudentDocumentationService.getDocumentations(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentDocumentationDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-documentations', 'detail', id],
    queryFn: () => StudentDocumentationService.getDocumentationById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
