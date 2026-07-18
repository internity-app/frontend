import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useGenerateCertificateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { internship_placement_id: number }) => {
      const res = await api.post("/v1/school/certificates/generate", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolCertificates"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};

export const useSignCertificateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.post(`/v1/school/certificates/${id}/sign`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolCertificates"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};

export const useDeleteCertificateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/school/certificates/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schoolCertificates"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    }
  });
};
