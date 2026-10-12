import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlacementService } from '@/services/School/Placements/placement.service';
import { saveDownloadedFile } from '@/lib/download';
import type { PlacementPayload, PlacementExportParams, PlacementDocumentationExportParams } from '@/types/School/Placements/placement';
import { useJobTrackerStore } from '@/stores/jobTracker';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreatePlacementMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: PlacementPayload) => PlacementService.createPlacement(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdatePlacementMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<PlacementPayload> }) => 
      PlacementService.updatePlacement(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
      queryClient.invalidateQueries({ queryKey: ['school-placements', 'detail'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeletePlacementMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => PlacementService.deletePlacement(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useFinalizePlacementMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => PlacementService.finalizePlacement(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBatchFinalizePlacementMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ placementIds, excludeIds }: { placementIds: number[]; excludeIds?: number[] }) => 
      PlacementService.batchFinalizePlacements(placementIds, excludeIds),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useExportPlacementsMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: PlacementExportParams) => PlacementService.exportPlacements(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', 'Ekspor Penempatan');
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useExportPlacementDocumentationsMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: PlacementDocumentationExportParams) => PlacementService.exportDocumentations(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', 'Unduh Dokumentasi (ZIP)');
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useImportPlacementMutation = () => {
  const queryClient = useQueryClient();
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: ({ file, schoolId }: { file: File; schoolId: number }) => 
      PlacementService.importPlacements(file, schoolId),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'import', 'Impor Data Penempatan');
      }
      queryClient.invalidateQueries({ queryKey: ['importBatches'] });
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

// Respons berupa file, tidak ada `message` sukses; unduhan browser menjadi umpan baliknya.
export const useDownloadPlacementImportTemplateMutation = () => {
  return useMutation({
    mutationFn: () => PlacementService.downloadImportTemplate(),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
