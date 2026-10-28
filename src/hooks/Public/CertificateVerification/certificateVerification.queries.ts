import { useQuery } from '@tanstack/vue-query';
import { CertificateVerificationService } from '@/services/Public/CertificateVerification/certificateVerification.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePublicCertificateQuery = (certificateNumber: Ref<string>) => {
  return useQuery({
    queryKey: ['public-certificate', certificateNumber],
    queryFn: () => CertificateVerificationService.getPublicCertificate(certificateNumber.value),
    enabled: () => !!certificateNumber.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
