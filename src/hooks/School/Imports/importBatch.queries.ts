import { useQuery } from '@tanstack/vue-query';
import { ImportBatchService } from '@/services/School/Imports/importBatch.service';
import type { ImportBatchFilters } from '@/types/School/Imports/importBatch';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import { unref, computed } from 'vue';

export const useImportBatchesQuery = (filters: Ref<ImportBatchFilters> | ImportBatchFilters) => {
  return useQuery({
    queryKey: ['importBatches', filters],
    queryFn: () => ImportBatchService.getImportBatches(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useImportBatchDetailQuery = (id: Ref<number | string | null> | number | string | null, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['importBatch', id],
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('ID is required');
      return ImportBatchService.getImportBatchDetail(resolvedId);
    },
    enabled: computed(() => !!unref(id) && (enabled ? enabled.value : true)),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
