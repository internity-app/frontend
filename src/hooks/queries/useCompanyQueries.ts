import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

export const useCompanyDetailQuery = (companyId: number | undefined, enabled = true) => {
  return useQuery({
    queryKey: ["companyDetail", companyId],
    queryFn: async () => {
      if (!companyId) return null;
      const res = await api.get(`/v1/school/companies/${companyId}`);
      return res.data;
    },
    enabled: enabled && !!companyId,
  });
};

export const useCompanyBranchesQuery = (page: number, search: string, companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_BRANCHES, search, page, companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/branches", { params });
      return {
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 15 }
      };
    },
    enabled,
  });
};

export const useAllCompanyBranchesQuery = (companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: ["allCompanyBranches", companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { per_page: 100 };
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/branches", { params });
      return res.data.data || [];
    },
    enabled,
  });
};

export const useCompanyWorkSchedulesQuery = (page: number, search: string, companyBranchId?: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.WORK_SCHEDULES, search, page, companyBranchId],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyBranchId) {
        params.company_branch_id = companyBranchId;
      }
      const res = await api.get("/v1/company/work-schedules", { params });
      return {
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 15 }
      };
    },
    enabled,
  });
};

export const useCompanyWorkScheduleDetailQuery = (id: number | undefined, enabled = true) => {
  return useQuery({
    queryKey: ["companyWorkScheduleDetail", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/v1/company/work-schedules/${id}`);
      return res.data;
    },
    enabled: enabled && !!id,
  });
};

export const useCompanySupervisorsQuery = (page: number, search: string, companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: ["companySupervisors", search, page, companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/supervisors", { params });
      return {
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 15 }
      };
    },
    enabled,
  });
};

export const useAllCompanySupervisorsQuery = (companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: ["allCompanySupervisors", companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { per_page: 100 };
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/supervisors", { params });
      return res.data.data || [];
    },
    enabled,
  });
};

export const useAllCompanyWorkSchedulesQuery = (companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: ["allCompanyWorkSchedules", companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { per_page: 100 };
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/work-schedules", { params });
      return res.data.data || [];
    },
    enabled,
  });
};

export const useCompanyAllocationsQuery = (page: number, status?: string, companyId?: number, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEYS.COMPANY_ALLOCATIONS, status, page, companyId],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (status) {
        params.status = status;
      }
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/allocations", { params });
      return {
        data: res.data.data || [],
        pagination: res.data || { current_page: 1, last_page: 1, total: 0, per_page: 15 }
      };
    },
    enabled,
  });
};
