import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AllocationService } from '@/services/Company/Allocations/allocation.service';
import type { AddPlacementAttendanceLocationPayload, AllocationPayload } from '@/types/Company/Allocations/allocation';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useUpdateAllocationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AllocationPayload }) =>
      AllocationService.updateAllocation(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-allocations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useAddAllocationAttendanceLocationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ placementId, payload }: { placementId: number; payload: AddPlacementAttendanceLocationPayload }) =>
      AllocationService.addAttendanceLocation(placementId, payload),
    onSuccess: (res, { placementId }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-allocations', 'attendance-locations', placementId] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances', 'today'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useRemoveAllocationAttendanceLocationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ placementId, locationId }: { placementId: number; locationId: number }) =>
      AllocationService.removeAttendanceLocation(placementId, locationId),
    onSuccess: (res, { placementId }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-allocations', 'attendance-locations', placementId] });
      queryClient.invalidateQueries({ queryKey: ['student-attendances', 'today'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
