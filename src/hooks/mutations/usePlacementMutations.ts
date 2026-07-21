import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useFinalizePlacementMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.post(`/v1/school/placements/${id}/finalize`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["placements"] });
      queryClient.invalidateQueries({ queryKey: ["allStudentsForPlacement"] });
      queryClient.invalidateQueries({ queryKey: ["schoolCertificates"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }
  });
};
