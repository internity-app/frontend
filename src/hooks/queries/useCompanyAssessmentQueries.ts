import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCompanyAssessmentsQuery = (filters: { internship_placement_id?: number; search?: string; per_page?: number } = {}, enabled = true) => {
  return useQuery({
    queryKey: ["companyAssessments", filters],
    queryFn: async () => {
      const res = await api.get("/v1/company/assessments", { params: filters });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
