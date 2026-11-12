import { useQuery } from '@tanstack/vue-query';
import { UserService } from '@/services/System/Users/user.service';
import type { UserFilters } from '@/types/System/Users/user';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import { unref, computed } from 'vue';

export const useUsersQuery = (filters: Ref<UserFilters> | UserFilters) => {
  return useQuery({
    queryKey: ['users', filters],
    queryFn: () => UserService.getUsers(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useUserDetailQuery = (id: Ref<number | string | null> | number | string | null) => {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('ID is required');
      return UserService.getUserDetail(resolvedId);
    },
    enabled: computed(() => !!unref(id)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useUserFilterOptionsQuery = () => {
  return useQuery({
    queryKey: ['userFilterOptions'],
    queryFn: () => UserService.getFilterOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAssignableRolesQuery = (enabled: Ref<boolean>) => {
  return useQuery({
    queryKey: ['assignableRoles'],
    queryFn: () => UserService.getAssignableRoles(),
    enabled,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useUserFormOptionsQuery = () => {
  return useQuery({
    queryKey: ['userFormOptions'],
    queryFn: () => UserService.getFormOptions(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
