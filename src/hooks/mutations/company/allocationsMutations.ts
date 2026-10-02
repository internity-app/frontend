import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, InternshipPlacement } from "@/types";

import { allocationsService } from "@/services/company/allocationsService";
import { PlacementInput } from "@/schemas/school/placementSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useUpdateCompanyAllocationMutation() {
  const queryClient = useQueryClient();

  return useMutation<InternshipPlacement, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<PlacementInput> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<PlacementInput> }) => {
      const response = await allocationsService.updateCompanyAllocation(id, payload);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.allocations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.allocationDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      toast.success("Penugasan berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function usePatchCompanyAllocationMutation() {
  const queryClient = useQueryClient();

  return useMutation<InternshipPlacement, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<PlacementInput> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<PlacementInput> }) => {
      const response = await allocationsService.patchCompanyAllocation(id, payload);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.allocations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.allocationDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      toast.success("Penugasan berhasil diperbarui parsial");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
