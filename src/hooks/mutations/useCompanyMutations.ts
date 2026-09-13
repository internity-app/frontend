import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { companyService, placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import {
  Company,
  CompanyPayload,
  CompanyBranch,
  CompanyBranchPayload,
  CompanySupervisor,
  CompanySupervisorPayload,
  WorkSchedule,
  WorkSchedulePayload,
  ApiErrorResponse,
  StoreBranchCalendarOverridePayload,
  UpdateAllocationPayload,
  BranchOverride,
  InternshipPlacement,
} from "@/types";

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Company>, AxiosError<ApiErrorResponse>, CompanyPayload>({
    mutationFn: async (payload: CompanyPayload) => {
      return await companyService.createSchoolCompany(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Company>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyPayload> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanyPayload> }) => {
      return await companyService.updateSchoolCompany(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await companyService.deleteSchoolCompany(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useCreateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, CompanyBranchPayload>({
    mutationFn: async (payload: CompanyBranchPayload) => {
      return await companyService.createBranch(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useUpdateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyBranchPayload> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanyBranchPayload> }) => {
      return await companyService.updateBranch(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await companyService.deleteBranch(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useCreateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<WorkSchedule>, AxiosError<ApiErrorResponse>, WorkSchedulePayload>({
    mutationFn: async (payload: WorkSchedulePayload) => {
      return await companyService.createShift(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
    },
  });
}

export function useUpdateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<WorkSchedule>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<WorkSchedulePayload> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<WorkSchedulePayload> }) => {
      return await companyService.updateShift(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.shiftDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await companyService.deleteShift(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
    },
  });
}

export function useCreateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanySupervisor>, AxiosError<ApiErrorResponse>, CompanySupervisorPayload>({
    mutationFn: async (payload: CompanySupervisorPayload) => {
      return await companyService.createSupervisor(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export function useUpdateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<CompanySupervisor>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanySupervisorPayload> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanySupervisorPayload> }) => {
      return await companyService.updateSupervisor(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await companyService.deleteSupervisor(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export function useUpdateCompanyAllocationMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: InternshipPlacement }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateAllocationPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateAllocationPayload }) => {
      return await placementService.updateAllocation(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.allocations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.allocationDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
    },
  });
}

export function useCreateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<BranchOverride>, AxiosError<ApiErrorResponse>, StoreBranchCalendarOverridePayload>({
    mutationFn: async (payload: StoreBranchCalendarOverridePayload) => {
      return await companyService.createBranchCalendarOverride(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}

export function useUpdateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<BranchOverride>, AxiosError<ApiErrorResponse>, { id: number | string; payload: StoreBranchCalendarOverridePayload }>({
    mutationFn: async ({ id, payload }) => {
      return await companyService.updateBranchCalendarOverride(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.scheduleDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchOverrideDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await companyService.deleteBranchCalendarOverride(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}
