import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { systemService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { TrashedFile, QueryParams, ApiResponse, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useFileTrashQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<TrashedFile>(
    queryKeys.fileTrash(params),
    () => systemService.getTrashedFiles(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useRestoreFileTrashMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<TrashedFile>>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => systemService.restoreTrashedFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["file-trash"] });
    },
  });
}

export function useForceDeleteFileTrashMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<void>>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => systemService.forceDeleteTrashedFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["file-trash"] });
    },
  });
}

