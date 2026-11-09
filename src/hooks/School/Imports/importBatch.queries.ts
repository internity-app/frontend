import { useQuery } from '@tanstack/vue-query';
import { ImportBatchService } from '@/services/School/Imports/importBatch.service';
import type { ImportBatchFilters } from '@/types/School/Imports/importBatch';
import { toast } from '@/lib/toast';
import { isTransientRequestError } from '@/lib/http';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import { unref } from 'vue';

/** Polling progres diulang terus, jadi galat sementara (429, jaringan) tidak ditoast agar tidak berulang tiap putaran. */
const notifyUnlessTransient = (error: AxiosError<ApiErrorResponse>) => {
  if (!isTransientRequestError(error)) toast.error(error.response?.data?.message as string);
  return false;
};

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

export const useImportProgressQuery = (id: Ref<number | string | null> | number | string | null) => {
  return useQuery({
    queryKey: ['importBatch', id],
    enabled: () => !!unref(id),
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('ID is required');
      return ImportBatchService.getImportProgress(resolvedId);
    },
    throwOnError: notifyUnlessTransient
  });
};

export const useImportBatchDetailQuery = (id: Ref<number | string | null> | number | string | null) => {
  return useQuery({
    queryKey: ['importBatch', id],
    enabled: () => !!unref(id),
    queryFn: () => {
      const resolvedId = unref(id);
      if (!resolvedId) throw new Error('ID is required');
      return ImportBatchService.getImportBatchDetail(resolvedId);
    },
    throwOnError: notifyUnlessTransient
  });
};
