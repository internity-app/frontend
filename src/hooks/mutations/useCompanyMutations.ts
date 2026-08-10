import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { companyService, placementService, userService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Company, CompanyBranch, WorkSchedule, CompanySupervisor, ApiErrorResponse } from "@/types";

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, Partial<Company>>({
    mutationFn: async (payload: Partial<Company>) => {
      const res = await companyService.createSchoolCompany(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Perusahaan mitra berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<Company> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<Company> }) => {
      const res = await companyService.updateSchoolCompany(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data perusahaan mitra berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteSchoolCompany(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Data perusahaan mitra berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useCreateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, Partial<CompanyBranch>>({
    mutationFn: async (payload: Partial<CompanyBranch>) => {
      const res = await companyService.createBranch(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kantor cabang berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useUpdateCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyBranch> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanyBranch> }) => {
      const res = await companyService.updateBranch(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data kantor cabang berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyBranchMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteBranch(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kantor cabang berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useCreateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, Partial<WorkSchedule>>({
    mutationFn: async (payload: Partial<WorkSchedule>) => {
      const res = await companyService.createShift(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Shift kerja berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
    },
  });
}

export function useUpdateCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<WorkSchedule> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<WorkSchedule> }) => {
      const res = await companyService.updateShift(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data shift kerja berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.shiftDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteShift(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Shift kerja berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
    },
  });
}

export function useCreateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, Partial<CompanySupervisor>>({
    mutationFn: async (payload: Partial<CompanySupervisor>) => {
      const res = await companyService.createSupervisor(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf pembimbing berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export function useUpdateCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanySupervisor> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Partial<CompanySupervisor> }) => {
      const res = await companyService.updateSupervisor(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data staf pembimbing berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteSupervisor(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Staf pembimbing berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.supervisors() });
    },
  });
}

export function useUpdateCompanyAllocationMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await placementService.updateAllocation(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Alokasi pembimbing lapangan berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.allocations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.allocationDetail(variables.id) });
    },
  });
}

export interface CreateCompanyWithAdminPayload {
  companyData: {
    name: string;
    email?: string;
    website?: string;
    student_quota: number;
    partnership_status: string;
  };
  adminData?: {
    full_name: string;
    username: string;
    email: string;
    password?: string;
  };
}

export function useCreateCompanyWithAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, CreateCompanyWithAdminPayload>({
    mutationFn: async ({ companyData, adminData }) => {
      // 1. Create Company
      const compRes = await companyService.createSchoolCompany(companyData);
      const createdCompany = compRes.data as { id?: number };
      const createdCompanyId = Number(createdCompany?.id);

      if (!createdCompanyId) {
        throw new Error("Gagal mendapatkan ID perusahaan yang baru dibuat.");
      }

      // 2. Create Admin (if provided)
      if (adminData) {
        // Fetch Admin Role
        const rolesRes = await userService.getRoles();
        const rolesList = (rolesRes.data as unknown as { data?: { id: number; name: string; role_type: string }[] })?.data || (rolesRes.data as unknown as { id: number; name: string; role_type: string }[]) || [];
        
        let adminRoleId = rolesList.find((r) => r.name === "Admin Perusahaan" && r.role_type === "company")?.id;
        if (!adminRoleId) {
          adminRoleId = rolesList.find((r) => r.name.toLowerCase().includes("admin") && r.role_type === "company")?.id;
        }

        if (!adminRoleId) {
          throw new Error("Role Admin Perusahaan tidak ditemukan di sistem.");
        }

        // Create User
        const userRes = await userService.createUser({
          ...adminData,
          company_id: createdCompanyId,
          role_ids: [adminRoleId],
          position: "Admin Perusahaan",
        });

        const createdUser = (userRes.data as { data?: { id?: number, user_id?: number } })?.data || (userRes.data as { id?: number, user_id?: number });
        const createdUserId = Number(createdUser?.id || createdUser?.user_id);

        if (createdUserId) {
          // Link Supervisor ID to Company
          const supervisorsRes = await companyService.getSupervisors({ company_id: createdCompanyId });
          const supList = (supervisorsRes.data as { data?: { id: number; user_id: number }[] })?.data || (supervisorsRes.data as { id: number; user_id: number }[]) || [];
          
          const autoCreatedSup = supList.find((s) => Number(s.user_id) === Number(createdUserId));
          if (autoCreatedSup?.id) {
            await companyService.updateSchoolCompany(createdCompanyId, {
              admin_supervisor_id: autoCreatedSup.id,
            } as unknown as Partial<Company>);
          }
        }
      }

      return compRes.data;
    },
    onSuccess: () => {
      toast.success("Perusahaan mitra berhasil didaftarkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useCreateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, Record<string, unknown>>({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await companyService.createBranchCalendarOverride(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengecualian kalender cabang berhasil ditambahkan.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}

export function useUpdateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }) => {
      const res = await companyService.updateBranchCalendarOverride(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Pengecualian kalender cabang berhasil diperbarui.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.scheduleDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await companyService.deleteBranchCalendarOverride(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pengecualian kalender cabang berhasil dihapus.");
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
    },
  });
}
