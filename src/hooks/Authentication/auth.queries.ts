import { useQuery } from '@tanstack/vue-query';
import { watch } from 'vue';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/lib/stores/auth';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useProfileQuery = () => {
  const authStore = useAuthStore();

  const query = useQuery({
    queryKey: ['profile'],
    queryFn: AuthService.getProfile,
    enabled: () => authStore.isAuthenticated,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });

  watch(() => query.data.value, (newData) => {
    if (newData?.data && authStore.access_token) {
      authStore.setAuth(authStore.access_token, newData.data);
    }
  });

  return query;
};
