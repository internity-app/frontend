import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlacementService } from '@/services/School/Placements/placement.service';
import type { PlacementBulkPayload, PlacementPayload, PlacementUpdatePayload, PlacementExportParams } from '@/types/School/Placements/placement';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';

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

export const useCreateBulkPlacementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PlacementBulkPayload) => PlacementService.createBulkPlacements(payload),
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
    mutationFn: ({ id, payload }: { id: number; payload: Partial<PlacementUpdatePayload> }) => 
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

export const useBulkFinalizePlacementMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ placementIds, excludeIds }: { placementIds: number[]; excludeIds?: number[] }) =>
      PlacementService.bulkFinalizePlacements(placementIds, excludeIds),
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
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.placementsExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
