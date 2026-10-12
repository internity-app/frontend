import { useQuery } from '@tanstack/vue-query';
import { watch } from 'vue';
import { AuthService } from '@/services/Authentication/auth.service';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

/**
 * Query for fetching current user profile
 */
export const useProfileQuery = () => {
  const authStore = useAuthStore();

  const query = useQuery({
    queryKey: ['profile'],
    queryFn: AuthService.getProfile,
    enabled: authStore.isAuthenticated,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });

  // Sync with Pinia store when data is successfully fetched
  watch(() => query.data.value, (newData) => {
    if (newData?.data) {
      // Set user without overwriting the token
      authStore.setAuth(authStore.access_token as string, newData.data);
    }
  });

  return query;
};
