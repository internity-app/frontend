import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCompanyCertificatesListQuery = (filters: { internship_placement_id?: number; search?: string; status?: string; per_page?: number } = {}, enabled = true) => {
  return useQuery({
    queryKey: ["companyCertificates", filters],
    queryFn: async () => {
      const res = await api.get("/v1/company/certificates", { params: filters });
      return res.data?.data || res.data || [];
    },
    enabled
  });
};
