import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useAcademicYearsQuery = (page: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["academicYears", search, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/school/academic-years", { params });
      return {
        data: res.data.data || [],
        pagination: res.data.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      };
    },
    enabled
  });
};

export const useInternshipPeriodsQuery = (page: number, search: string, enabled = true) => {
  return useQuery({
    queryKey: ["internshipPeriods", search, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page };
      if (search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get("/v1/school/internship-periods", { params });
      return {
        data: res.data.data || [],
        pagination: res.data.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 }
      };
    },
    enabled
  });
};

export const useAllAcademicYearsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allAcademicYears"],
    queryFn: async () => {
      const res = await api.get("/v1/school/academic-years", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled
  });
};

export const useAllInternshipPeriodsQuery = (enabled = true) => {
  return useQuery({
    queryKey: ["allInternshipPeriods"],
    queryFn: async () => {
      const res = await api.get("/v1/school/internship-periods", {
        params: { per_page: 100 }
      });
      return res.data.data || [];
    },
    enabled
  });
};
