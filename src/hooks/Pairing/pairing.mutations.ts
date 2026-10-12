import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PairingService } from '@/services/Pairing/pairing.service';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/stores/auth';
import type { ClaimPairingPayload } from '@/types/Pairing/pairing';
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
      // Role Guardian baru ditambahkan backend saat klaim; muat ulang profil agar menu dan dashboard sesuai
      try {
        await queryClient.invalidateQueries({ queryKey: ['profile'] });
        const profile = await queryClient.fetchQuery({ queryKey: ['profile'], queryFn: AuthService.getProfile });
        if (profile?.data && authStore.access_token) authStore.setAuth(authStore.access_token, profile.data);
      } catch {
        // abaikan: profil akan dimuat ulang pada navigasi berikutnya
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['guardian-my-students'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
