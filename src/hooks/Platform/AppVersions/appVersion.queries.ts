import { useQuery } from '@tanstack/vue-query';
import { AppVersionService } from '@/services/Platform/AppVersions/appVersion.service';
import type { AppVersionChangelogParams, AppVersionCheckParams, AppVersionFilters } from '@/types/Platform/AppVersions/appVersion';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useAppVersionsQuery = (filters: Ref<AppVersionFilters>) => {
  return useQuery({
    queryKey: ['platform-app-versions', filters],
    queryFn: () => AppVersionService.getVersions(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useAppVersionDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['platform-app-versions', 'detail', id],
    queryFn: () => AppVersionService.getVersionById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};

export const useAppVersionChangelogQuery = (params: Ref<AppVersionChangelogParams>) => {
  return useQuery({
    queryKey: ['app-versions-changelog', params],
    queryFn: () => AppVersionService.getChangelog(params.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

// Dijalankan hanya setelah pengguna mengirim parameter (null = belum ada yang dicek)
export const useCheckAppVersionQuery = (params: Ref<AppVersionCheckParams | null>) => {
  return useQuery({
    queryKey: ['app-versions-check', params],
    queryFn: () => AppVersionService.checkVersion(params.value as AppVersionCheckParams),
    enabled: () => params.value !== null,
    throwOnError: onQueryError,
  });
};
