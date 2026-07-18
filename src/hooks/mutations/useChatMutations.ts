import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { QUERY_KEYS } from "@/constants/queryKeys";

export const useCreatePrivateRoomMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (recipientId: number) => {
      const res = await api.post("/v1/chats/rooms/private", {
        recipient_id: recipientId,
      });
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_ROOMS] });
    },
  });
};

export const useSendMessageMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ roomId, payload }: { roomId: number; payload: FormData }) => {
      const res = await api.post(`/v1/chats/rooms/${roomId}/messages`, payload, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return res.data?.data || res.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.CHAT_MESSAGES, variables.roomId],
      });
      queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.CHAT_ROOMS],
      });
    },
  });
};
