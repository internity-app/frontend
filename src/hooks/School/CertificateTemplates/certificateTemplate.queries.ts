import { useQuery, keepPreviousData } from '@tanstack/vue-query';
import { CertificateTemplateService } from '@/services/School/CertificateTemplates/certificateTemplate.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { CertificateTemplateFilters } from '@/types/School/CertificateTemplates/certificateTemplate';
import { toast } from '@/lib/toast';

export const useCertificateTemplatesQuery = (filters: Ref<CertificateTemplateFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-certificate-templates', 'list', filters],
    queryFn: () => CertificateTemplateService.getTemplates(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: keepPreviousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCertificateTemplateOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-certificate-templates', 'options'],
    queryFn: () => CertificateTemplateService.getTemplateOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCertificateTemplateDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-certificate-templates', 'detail', id],
    queryFn: () => CertificateTemplateService.getTemplateById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
