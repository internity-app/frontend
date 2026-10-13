import { useQuery } from '@tanstack/vue-query';
import { StudentCertificateService } from '@/services/Student/Certificates/certificate.service';
import type { StudentCertificateFilters } from '@/types/Student/Certificates/certificate';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useStudentCertificatesQuery = (filters: Ref<StudentCertificateFilters>) => {
  return useQuery({
    queryKey: ['student-certificates', filters],
    queryFn: () => StudentCertificateService.getCertificates(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const useStudentCertificateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-certificates', 'detail', id],
    queryFn: () => StudentCertificateService.getCertificateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
