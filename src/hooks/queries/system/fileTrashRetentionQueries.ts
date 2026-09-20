import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { TrashedFile, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";
import { fileTrashRetentionService } from "@/services";

export function useFileTrashQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<TrashedFile>(
    queryKeys.fileTrash(params),
    () => fileTrashRetentionService.getTrashedFiles(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useRestoreFileTrashMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<TrashedFile>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => fileTrashRetentionService.restoreTrashedFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["file-trash"] });
    },
  });
}

export function useForceDeleteFileTrashMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => fileTrashRetentionService.forceDeleteTrashedFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["file-trash"] });
    },
  });
}


