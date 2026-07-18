import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useUploadCompanyCertificateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      internship_placement_id: number;
      certificate_file: File;
    }) => {
      const formData = new FormData();
      formData.append("internship_placement_id", String(payload.internship_placement_id));
      formData.append("certificate_file", payload.certificate_file);
      const res = await api.post("/v1/company/certificates", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyCertificates"] });
    }
  });
};

export const useDeleteCompanyCertificateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/company/certificates/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companyCertificates"] });
    }
  });
};
