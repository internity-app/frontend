import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { useRouter } from 'vue-router';
import { PairingService } from '@/services/Pairing/pairing.service';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/stores/auth';
import type { ClaimPairingPayload, RegisterGuardianPayload } from '@/types/Pairing/pairing';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useClaimPairingMutation = () => {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();

  return useMutation({
    mutationFn: (payload: ClaimPairingPayload) => PairingService.claim(payload),
    onSuccess: async (res) => {
      toast.success(res.message);
      try {
        await queryClient.invalidateQueries({ queryKey: ['profile'] });
        const profile = await queryClient.fetchQuery({ queryKey: ['profile'], queryFn: AuthService.getProfile });
        if (profile?.data && authStore.access_token) authStore.setAuth(authStore.access_token, profile.data);
      } catch {
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['guardian-my-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useRegisterGuardianMutation = () => {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: ({ code, payload }: { code: string; payload: RegisterGuardianPayload }) =>
      PairingService.registerGuardian(code, payload),
    onSuccess: (res) => {
      authStore.setAuth(res.data.access_token, res.data.user, res.data.expires_in);
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['guardian-my-students'] });
      router.push('/dashboard');
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status !== 422) {
        toast.error(error.response?.data?.message as string);
      }
    },
  });
};
