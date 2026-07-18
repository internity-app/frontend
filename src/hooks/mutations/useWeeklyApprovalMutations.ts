import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useSignWeeklyApprovalMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, signatureFile }: { id: number; signatureFile?: File | null }) => {
      // If there is a file, we send as multipart/form-data
      if (signatureFile) {
        const formData = new FormData();
        formData.append("signature_file", signatureFile);
        const res = await api.post(`/v1/student/weekly-approvals/${id}/sign`, formData, {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        });
        return res.data;
      } else {
        // Otherwise, send empty payload to use Master Signature
        const res = await api.post(`/v1/student/weekly-approvals/${id}/sign`, {});
        return res.data;
      }
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["weeklyApprovals"] });
      queryClient.invalidateQueries({ queryKey: ["weeklyApprovalDetail", variables.id] });
    }
  });
};
