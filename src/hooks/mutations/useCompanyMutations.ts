import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companyService, placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Company, CompanyBranch, WorkSchedule, CompanySupervisor } from "@/types";

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Company>) => {
      const res = await companyService.createSchoolCompany(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Perusahaan mitra berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<Company> }) => {
      const res = await companyService.updateSchoolCompany(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data perusahaan mitra berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteSchoolCompany(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data perusahaan mitra berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useCreateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<CompanyBranch> & Record<string, unknown>) => {
      const res = await companyService.createBranch(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kantor cabang berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["company", "branches"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanyBranch> & Record<string, unknown> }) => {
      const res = await companyService.updateBranch(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data kantor cabang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company", "branches"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteBranch(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kantor cabang berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["company", "branches"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useCreateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<WorkSchedule> & Record<string, unknown>) => {
      const res = await companyService.createShift(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Shift kerja berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["company", "shifts"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<WorkSchedule> & Record<string, unknown> }) => {
      const res = await companyService.updateShift(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data shift kerja berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company", "shifts"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.shiftDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteShift(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Shift kerja berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["company", "shifts"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useCreateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<CompanySupervisor> & Record<string, unknown>) => {
      const res = await companyService.createSupervisor(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf pembimbing berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["company", "staffs"] });
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanySupervisor> & Record<string, unknown> }) => {
      const res = await companyService.updateSupervisor(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data staf pembimbing berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company", "staffs"] });
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteSupervisor(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf pembimbing berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["company", "staffs"] });
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateCompanyAllocationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await placementService.updateAllocation(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Alokasi pembimbing lapangan berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["company", "allocations"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.allocationDetail(variables.id) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
