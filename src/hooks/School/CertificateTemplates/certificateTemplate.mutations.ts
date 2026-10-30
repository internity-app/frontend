import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CertificateTemplateService } from '@/services/School/CertificateTemplates/certificateTemplate.service';
import type { CertificateTemplatePayload } from '@/types/School/CertificateTemplates/certificateTemplate';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const useTemplateMutationHandlers = () => {
  const queryClient = useQueryClient();

  return {
    onSuccess: (res: { message: string }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-certificate-templates'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  };
};

export const useCreateCertificateTemplateMutation = () => {
  return useMutation({
    mutationFn: (payload: CertificateTemplatePayload) => CertificateTemplateService.createTemplate(payload),
    ...useTemplateMutationHandlers()
  });
};

export const useUpdateCertificateTemplateMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CertificateTemplatePayload }) => CertificateTemplateService.updateTemplate(id, payload),
    ...useTemplateMutationHandlers()
  });
};

export const useDeleteCertificateTemplateMutation = () => {
  return useMutation({
    mutationFn: (id: number) => CertificateTemplateService.deleteTemplate(id),
    ...useTemplateMutationHandlers()
  });
};

export const useDuplicateCertificateTemplateMutation = () => {
  return useMutation({
    mutationFn: (id: number) => CertificateTemplateService.duplicateTemplate(id),
    ...useTemplateMutationHandlers()
  });
};

export const useActivateCertificateTemplateMutation = () => {
  return useMutation({
    mutationFn: (id: number) => CertificateTemplateService.activateTemplate(id),
    ...useTemplateMutationHandlers()
  });
};
