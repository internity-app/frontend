import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const useCreateFollowUpMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      internship_placement_id: number;
      category: string;
      content: string;
      status?: string;
    }) => {
      const res = await api.post("/v1/school/follow-ups", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followUps"] });
    }
  });
};

export const useUpdateFollowUpMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { category?: string; content?: string; status?: string } }) => {
      const res = await api.put(`/v1/school/follow-ups/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followUps"] });
    }
  });
};

export const useDeleteFollowUpMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/v1/school/follow-ups/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followUps"] });
    }
  });
};
