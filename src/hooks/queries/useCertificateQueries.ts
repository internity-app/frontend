import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useSchoolCertificatesQuery = (page: number, perPage: number, search = "", status = "") => {
  return useQuery({
    queryKey: ["schoolCertificates", page, perPage, search, status],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      const res = await api.get("/v1/school/certificates", { params });
      return {
        data: res.data?.data || res.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      };
    }
  });
};

export const useCertificateDetailQuery = (id: number, enabled = true) => {
  return useQuery({
    queryKey: ["certificateDetail", id],
    queryFn: async () => {
      const res = await api.get(`/v1/school/certificates/${id}`);
      return res.data?.data || res.data || null;
    },
    enabled: enabled && !!id
  });
};
