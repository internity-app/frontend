import { useQuery } from '@tanstack/vue-query';
import { RoleService } from '@/services/System/Roles/role.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import { unref, computed } from 'vue';

export const useRolesQuery = () => {
  return useQuery({
    queryKey: ['roles'],
    queryFn: () => RoleService.getRoles(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePermissionsCatalogQuery = () => {
  return useQuery({
    queryKey: ['permissionsCatalog'],
    queryFn: () => RoleService.getPermissionsCatalog(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useRolePermissionsQuery = (id: Ref<number | string | null> | number | string | null) => {
  return useQuery({
    queryKey: ['rolePermissions', id],
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('Role ID is required');
      return RoleService.getRolePermissions(resolvedId);
    },
    enabled: computed(() => !!unref(id)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlatformSchoolsQuery = (search?: Ref<string>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['platform-schools', 'options', search ?? ''],
    queryFn: () => RoleService.getPlatformSchools(search?.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
