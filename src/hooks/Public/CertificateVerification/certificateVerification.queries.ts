import { useQuery } from '@tanstack/vue-query';
import { CertificateVerificationService } from '@/services/Public/CertificateVerification/certificateVerification.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePublicCertificateQuery = (verificationCode: Ref<string>) => {
  return useQuery({
    queryKey: ['public-certificate', verificationCode],
    queryFn: () => CertificateVerificationService.getPublicCertificate(verificationCode.value),
    enabled: () => !!verificationCode.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
