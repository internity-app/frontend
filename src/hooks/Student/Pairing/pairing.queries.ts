import { useQuery } from '@tanstack/vue-query';
import type { Ref } from 'vue';
import { StudentPairingService } from '@/services/Student/Pairing/pairing.service';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useActivePairingTokenQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-pairing', 'active-token'],
    queryFn: () => StudentPairingService.getActiveToken(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: onQueryError,
  });
};

export const useConnectedGuardiansQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['student-pairing', 'guardians'],
    queryFn: () => StudentPairingService.getGuardians(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: onQueryError,
  });
};
