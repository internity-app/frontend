import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const usePlacementsQuery = (
  page: number, 
  perPage: number, 
  search: string, 
  periodId: string, 
  companyId: string, 
  supervisorId: string, 
  status: string, 
  enabled = true
) => {
  return useQuery({
    queryKey: ["placements", search, periodId, companyId, supervisorId, status, perPage, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (periodId) {
        params.internship_period_id = periodId;
      }
      if (companyId) {
        params.company_id = companyId;
      }
      if (supervisorId) {
        params.school_supervisor_id = supervisorId;
      }
      if (status) {
        params.status = status;
      }
      const res = await api.get("/v1/school/placements", { params });
      return {
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    },
    enabled
  });
};

export const usePlacementDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["placementDetail", id],
    queryFn: async () => {
      const res = await api.get("/v1/school/placements", {
        params: { per_page: 1000 }
      });
      const list = res.data?.data || res.data || [];
      const item = list.find((p: { id: number | string }) => p.id === id);
      return item || null;
    },
    enabled: enabled && !!id
  });
};

export const useAllStudentsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allStudentsForPlacement"],
    queryFn: async () => {
      const res = await api.get("/v1/school/students", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useAllCompaniesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allCompaniesForPlacement"],
    queryFn: async () => {
      const res = await api.get("/v1/school/companies", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};

export const useAllAssessmentTemplatesQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allAssessmentTemplatesForPlacement"],
    queryFn: async () => {
      const res = await api.get("/v1/school/assessment-templates", {
        params: { per_page: 1000 }
      });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
