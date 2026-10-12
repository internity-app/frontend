import { useQuery } from '@tanstack/vue-query';
import { PairingService } from '@/services/Pairing/pairing.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePairingPreviewQuery = (code: Ref<string>) => {
  return useQuery<Awaited<ReturnType<typeof PairingService.getPreview>>, AxiosError<ApiErrorResponse>>({
    queryKey: ['pairing-preview', code],
    queryFn: () => PairingService.getPreview(code.value),
    enabled: () => code.value.length > 0,
    throwOnError: (error) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
