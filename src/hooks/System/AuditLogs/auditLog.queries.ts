import { useQuery } from '@tanstack/vue-query';
import { AuditLogService } from '@/services/System/AuditLogs/auditLog.service';
import type { AuditLogFilters } from '@/types/System/AuditLogs/auditLog';
import type { Ref } from 'vue';
import { unref, computed } from 'vue';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useAuditLogsQuery = (filters: Ref<AuditLogFilters> | AuditLogFilters) => {
  return useQuery({
    queryKey: ['auditLogs', filters],
    queryFn: () => AuditLogService.getAuditLogs(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAuditLogDetailQuery = (id: Ref<number | string | null> | number | string | null) => {
  return useQuery({
    queryKey: ['auditLog', id],
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('ID is required');
      return AuditLogService.getAuditLogDetail(resolvedId);
    },
    enabled: computed(() => !!unref(id)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
