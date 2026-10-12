import { useQuery } from '@tanstack/vue-query';
import { FileTrashService } from '@/services/System/FileTrash/fileTrash.service';
import type { FileTrashFilters } from '@/types/System/FileTrash/fileTrash';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import { unref } from 'vue';

export const useTrashedFilesQuery = (filters: Ref<FileTrashFilters> | FileTrashFilters) => {
  return useQuery({
    queryKey: ['trashedFiles', filters],
    queryFn: () => FileTrashService.getTrashedFiles(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
